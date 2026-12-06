/**
 * The languages Lyra Pet speaks (ADR 0015). English (Australian) is the
 * default and the source text; the others are translations, flagged for
 * native review in the ADR.
 */
export const LOCALES = ["en", "zh-Hans", "vi", "ja", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lyra_locale";

/** Each language's name in itself, for the language picker. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", "zh-Hans": "简体中文", vi: "Tiếng Việt", ja: "日本語", ko: "한국어" };

/** A short form for tight spaces such as a phone's top bar. */
export const LOCALE_SHORT: Record<Locale, string> = { en: "EN", "zh-Hans": "中文", vi: "VI", ja: "日本語", ko: "한국어" };

/** The `lang` attribute and the locale used to format dates and numbers. */
export const LOCALE_TAGS: Record<Locale, string> = { en: "en-AU", "zh-Hans": "zh-Hans-CN", vi: "vi-VN", ja: "ja-JP", ko: "ko-KR" };

/** Our language code for a next-intl locale, which is the full tag (en-AU) so dates and numbers format the Australian way. */
export function localeFromTag(tag: string): Locale {
  return LOCALES.find((l) => LOCALE_TAGS[l] === tag || l === tag) ?? DEFAULT_LOCALE;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Best match for a browser's Accept-Language header, or null. Chinese variants other than Traditional map to Simplified. */
export function matchAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.trim().slice(2) ?? 1);
      return { tag: tag.toLowerCase(), q: Number.isFinite(q) ? q : 0 };
    })
    .filter((w) => w.tag && w.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    if (tag.startsWith("en")) return "en";
    if (tag.startsWith("zh")) {
      // Traditional Chinese readers (Taiwan, Hong Kong) aren't served yet; English is the safer fallback.
      if (/^zh-(hant|tw|hk|mo)/.test(tag)) continue;
      return "zh-Hans";
    }
    if (tag.startsWith("vi")) return "vi";
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("ko")) return "ko";
  }
  return null;
}
