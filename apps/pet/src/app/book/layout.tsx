import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Brand } from "@/components/Brand";
import { LanguagePicker } from "@/components/LanguagePicker";
import { LegalLinks } from "@/components/legal/LegalLinks";

/** Public booking pages: no app chrome, the salon's name leads; a quiet "powered by" footer. */
export default function BookLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("publicBook");
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-3xl justify-end px-4 pt-3">
        <LanguagePicker compact />
      </div>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-12">{children}</main>
      <footer className="border-t border-border py-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 text-xs text-muted">
          <span>{t("poweredBy")}</span>
          <Brand href="/" />
        </div>
        <LegalLinks className="mx-auto mt-2 max-w-3xl px-4 text-xs text-muted" />
      </footer>
    </div>
  );
}
