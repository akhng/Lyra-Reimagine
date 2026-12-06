import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type en from "../../messages/en.json";

export type TitleKey = keyof (typeof en)["titles"];

/** `export const generateMetadata = titled("signIn")`: a page title in the visitor's language. */
export function titled(key: TitleKey) {
  return async (): Promise<Metadata> => ({ title: (await getTranslations("titles"))(key) });
}
