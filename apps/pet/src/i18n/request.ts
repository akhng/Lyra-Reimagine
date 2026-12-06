import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, matchAcceptLanguage, type Locale } from "./locales";

/**
 * The language for this request (ADR 0015): the visitor's choice (a cookie,
 * also saved on their account), else their browser's language, else English.
 * No language in the URL, so every existing link and the Android app's start
 * address keep working.
 */
export async function requestLocale(): Promise<Locale> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return matchAcceptLanguage((await headers()).get("accept-language")) ?? DEFAULT_LOCALE;
}

export default getRequestConfig(async () => {
  const locale = await requestLocale();
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    // Salons are in Australia; pages that know a salon's own time zone pass it explicitly.
    timeZone: "Australia/Melbourne",
  };
});
