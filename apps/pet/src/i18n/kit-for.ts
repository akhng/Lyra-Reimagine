import { createFormatter, createTranslator } from "next-intl";
import { textKit, type TextKit } from "./kit";
import { LOCALE_TAGS, type Locale } from "./locales";

/**
 * A text kit for a language chosen by data rather than by the request, such
 * as an email in the recipient's saved language (ADR 0015).
 */
export async function kitFor(locale: Locale, namespace: "ntext" | "mail"): Promise<TextKit> {
  const messages = (await import(`../../messages/${locale}.json`)).default;
  const tag = LOCALE_TAGS[locale];
  return textKit(createTranslator({ locale: tag, messages, namespace }), createFormatter({ locale: tag }));
}
