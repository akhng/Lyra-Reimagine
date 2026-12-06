import { getTranslations } from "next-intl/server";
import { Brand } from "@/components/Brand";
import { LanguagePicker } from "@/components/LanguagePicker";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { Mascot } from "@/components/mascots/Mascot";

/** Sign-in and sign-up: a welcoming illustrated panel with Coco waving hello (ADR 0003). */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-glow lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Brand />
        <div className="relative mx-auto flex items-end gap-2">
          <Mascot name="mochi" mood="curious" className="w-40" />
          <Mascot name="coco" mood="excited" pose="wave" className="w-60" />
          <Mascot name="luna" mood="happy" className="w-36" />
        </div>
        <p className="max-w-md font-display text-3xl leading-tight font-semibold text-ink">{t("panelLine")}</p>
      </aside>
      <div className="flex flex-col">
        <header className="flex items-center justify-between gap-3 px-6 py-5 lg:justify-end">
          <span className="lg:hidden">
            <Brand />
          </span>
          <LanguagePicker />
        </header>
        <main id="main" className="flex flex-1 flex-col items-center justify-start px-4 pb-16 sm:justify-center">
          <Mascot name="coco" mood="excited" pose="wave" className="mb-2 w-28 lg:hidden" />
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="flex justify-center px-4 pb-6 text-sm text-muted">
          <LegalLinks />
        </footer>
      </div>
    </div>
  );
}
