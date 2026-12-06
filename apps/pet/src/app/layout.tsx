import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ServiceWorker } from "@/components/ServiceWorker";
import { LOCALE_TAGS, isLocale } from "@/i18n/locales";
import { BRAND_BACKGROUND } from "@/lib/brand";
import "./globals.css";

// Vietnamese needs its own glyph subset; Chinese, Japanese and Korean use the device's fonts (globals.css).
const nunito = Nunito({ subsets: ["latin", "vietnamese"], variable: "--font-nunito", display: "swap" });
const baloo = Baloo_2({ subsets: ["latin", "vietnamese"], variable: "--font-baloo", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("titles");
  return {
    title: { default: "Lyra Pet", template: "%s · Lyra Pet" },
    description: t("description"),
    applicationName: "Lyra Pet",
    // Added to the home screen on iPhone: full screen, with its own name (ADR 0010).
    appleWebApp: { capable: true, title: "Lyra Pet", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = { themeColor: BRAND_BACKGROUND, width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers opts pages into dynamic rendering so Next.js can attach the CSP nonce to its scripts.
  await headers();
  const locale = await getLocale();
  return (
    <html lang={isLocale(locale) ? LOCALE_TAGS[locale] : "en-AU"} className={`${nunito.variable} ${baloo.variable}`}>
      <body className="min-h-dvh">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
