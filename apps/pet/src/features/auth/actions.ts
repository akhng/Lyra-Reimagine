"use server";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { serverEnv } from "@lyra/platform/env";
import { safeNextPath } from "@lyra/platform/auth/safe-redirect";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { rememberLocale } from "@/features/i18n/cookie";
import { isLocale, localeFromTag } from "@/i18n/locales";
import { myPlace, rememberPlace } from "@/features/region/cookie";
import { findPlace } from "@/features/region/places";
import { signInMessage, signUpMessage } from "./messages";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

// Schema messages are keys into `auth.errors`, shown in the visitor's language (ADR 0015).
const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "nameRequired").max(120),
  email: z.email("emailInvalid").max(254),
  password: z.string().min(10, "passwordShort").max(128),
});
const ERROR_KEYS = ["nameRequired", "emailInvalid", "passwordShort", "passwordRequired"] as const;

async function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const t = await getTranslations("auth.errors");
  return Object.fromEntries(issues.map((i) => [String(i.path[0]), (ERROR_KEYS as readonly string[]).includes(i.message) ? t(i.message as (typeof ERROR_KEYS)[number]) : t("signInFailed")]));
}

export async function signUpAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({ fullName: form.get("fullName"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { fields: await fieldErrors(parsed.error.issues) };
  const db = await createSupabaseServerClient();
  const intent = form.get("intent") === "business" ? "business" : "owner";
  const { error } = await db.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // After confirming, back to where they started (an invite link), else home. The language they signed up in goes with the account.
    options: { data: { full_name: parsed.data.fullName, intent, locale: localeFromTag(await getLocale()), ...placeMeta(await myPlace()) }, emailRedirectTo: `${serverEnv().APP_URL}/auth/callback?next=${encodeURIComponent(safeNextPath(String(form.get("next") ?? "")))}` },
  });
  if (error) {
    // Codes and statuses only — never the email address.
    logger.warn({ code: error.code, status: error.status }, "sign-up failed");
    const key = signUpMessage(error);
    if (key) return { error: (await getTranslations("auth.errors"))(key) };
  }
  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

const signInSchema = z.object({ email: z.email("emailInvalid"), password: z.string().min(1, "passwordRequired") });

export async function signInAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { fields: await fieldErrors(parsed.error.issues) };
  const db = await createSupabaseServerClient();
  const { data, error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    logger.warn({ code: error.code, status: error.status }, "sign-in failed");
    return { error: (await getTranslations("auth.errors"))(signInMessage(error)) };
  }
  // The language and suburb saved on their account follow them to this device.
  const saved = data.user?.user_metadata?.locale;
  if (isLocale(saved)) await rememberLocale(saved);
  const meta = data.user?.user_metadata ?? {};
  const savedPlace = typeof meta.postcode === "string" && typeof meta.suburb === "string" ? findPlace(meta.postcode, meta.suburb) : null;
  if (savedPlace) await rememberPlace(savedPlace);
  redirect(safeNextPath(String(form.get("next") ?? "")));
}

/** Signs out; an optional `next` (e.g. an invite link) is kept for signing back in. */
export async function signOutAction(form?: FormData) {
  const db = await createSupabaseServerClient();
  await db.auth.signOut();
  const next = form?.get("next");
  redirect(typeof next === "string" && next ? `/login?next=${encodeURIComponent(safeNextPath(next))}` : "/login");
}

/** A suburb chosen before signing up goes onto the new account. */
const placeMeta = (p: Awaited<ReturnType<typeof myPlace>>) => (p ? { country: "AU", state: p.state, postcode: p.postcode, suburb: p.suburb } : {});
