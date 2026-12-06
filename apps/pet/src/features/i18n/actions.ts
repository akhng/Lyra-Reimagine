"use server";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { isLocale } from "@/i18n/locales";
import { rememberLocale } from "./cookie";

/** Switch language (ADR 0015): a cookie for this device, and the account (so it follows them, and emails can use it later). */
export async function setLocaleAction(locale: string): Promise<{ ok: boolean }> {
  if (!isLocale(locale)) return { ok: false };
  await rememberLocale(locale);
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getClaims();
  if (data?.claims?.sub) {
    const { error } = await db.auth.updateUser({ data: { locale } });
    if (error) logger.warn({ code: error.code, status: error.status }, "saving language to account failed");
  }
  return { ok: true };
}
