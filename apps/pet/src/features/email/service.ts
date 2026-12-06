import "server-only";
import { serverEnv } from "@lyra/platform/env";
import { logger } from "@lyra/platform/logger";
import { createSupabaseAdminClient } from "@lyra/platform/supabase/admin";
import { kitFor } from "../../i18n/kit-for";
import { DEFAULT_LOCALE, isLocale, LOCALE_TAGS, type Locale } from "../../i18n/locales";
import { fakeEmailProvider } from "./fake";
import { resendProvider } from "./resend";
import type { EmailProvider } from "./provider";
import { renderEmail, type EmailData } from "./templates";

/** The configured email provider, or null when emails are switched off (EMAIL_PROVIDER=none). */
export function emailProvider(): EmailProvider | null {
  const env = serverEnv();
  if (env.EMAIL_PROVIDER === "fake") {
    // Test-only stand-in; never in production.
    if (process.env.VERCEL_ENV === "production") return null;
    return fakeEmailProvider(env.EMAIL_FAKE_URL);
  }
  if (env.EMAIL_PROVIDER === "resend") {
    // Misconfigured: send nothing (emails wait, then lapse after a day) rather than fail the decline.
    if (!env.RESEND_API_KEY || env.EMAIL_FROM.includes(".test>")) {
      logger.warn({ hasKey: !!env.RESEND_API_KEY }, "resend needs RESEND_API_KEY and EMAIL_FROM on a verified domain");
      return null;
    }
    return resendProvider(env.RESEND_API_KEY);
  }
  return null;
}

/**
 * Delivers queued customer emails (email_outbox). Safe to call often and from
 * several places at once: rows are claimed with SKIP LOCKED, failures are
 * retried up to five times, and rows older than a day are skipped. Never
 * throws; logs ids and counts only, never addresses or content.
 *
 * Service role: the outbox has no user policies, and the recipient's address
 * comes from Supabase Auth for the row's own user_id (written by a trigger).
 */
export async function processEmailOutbox(limit = 20): Promise<number> {
  const provider = emailProvider();
  if (!provider) return 0;
  const env = serverEnv();
  const admin = createSupabaseAdminClient();
  const { data: rows, error } = await admin.rpc("claim_email_outbox", { p_limit: limit });
  if (error) {
    logger.warn({ code: error.code }, "email outbox claim failed");
    return 0;
  }
  let sent = 0;
  for (const row of rows ?? []) {
    try {
      const { data: u, error: userError } = await admin.auth.admin.getUserById(row.user_id);
      if (userError || !u.user?.email) throw new Error("recipient not found");
      const meta = (u.user.user_metadata ?? {}) as { full_name?: unknown; locale?: unknown };
      const firstName = typeof meta.full_name === "string" ? meta.full_name.split(" ")[0] : null;
      // In the language the recipient last chose (saved on their account, ADR 0015).
      const locale = isLocale(meta.locale) ? meta.locale : DEFAULT_LOCALE;
      const email = renderEmail(row.kind, (row.data ?? {}) as EmailData, { appUrl: env.APP_URL, firstName, lang: LOCALE_TAGS[locale] }, await kitFor(locale, "mail"));
      if (!email) {
        await admin.from("email_outbox").update({ status: "skipped", last_error: "no template" }).eq("id", row.id);
        continue;
      }
      await provider.send({ ...email, from: env.EMAIL_FROM, to: u.user.email, idempotencyKey: `email-outbox-${row.id}` });
      await admin.from("email_outbox").update({ status: "sent", sent_at: new Date().toISOString(), last_error: null }).eq("id", row.id);
      sent++;
    } catch (e) {
      const message = e instanceof Error ? e.message.slice(0, 200) : "unknown";
      // Back to pending for another try, unless this was the last allowed attempt.
      await admin.from("email_outbox").update({ status: row.attempts >= 5 ? "failed" : "pending", last_error: message }).eq("id", row.id);
      logger.warn({ emailId: row.id, kind: row.kind, attempt: row.attempts, err: message.slice(0, 80) }, "email send failed");
    }
  }
  if (sent) logger.info({ sent }, "emails sent");
  return sent;
}

/**
 * Sends one email straight away, to an address that may not have an account yet (a staff
 * invitation, ADR 0012). Not queued: the content can include a one-time link that must never be
 * stored. Written in `locale` (the sender's language, since the recipient may have no account yet).
 * Returns whether it was sent; never throws, never logs the address.
 */
export async function sendDirectEmail(to: string, kind: string, data: EmailData, idempotencyKey: string, locale: Locale): Promise<boolean> {
  const provider = emailProvider();
  if (!provider) return false;
  const env = serverEnv();
  const email = renderEmail(kind, data, { appUrl: env.APP_URL, lang: LOCALE_TAGS[locale] }, await kitFor(locale, "mail"));
  if (!email) return false;
  try {
    await provider.send({ ...email, from: env.EMAIL_FROM, to, idempotencyKey });
    return true;
  } catch (e) {
    logger.warn({ kind, err: e instanceof Error ? e.message.slice(0, 80) : "unknown" }, "direct email failed");
    return false;
  }
}
