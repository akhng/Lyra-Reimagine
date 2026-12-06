import { CalendarHeart, Camera, ClipboardList, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@lyra/ui";
import { getSessionUser } from "@lyra/platform/auth/session";
import { Brand } from "@/components/Brand";
import { LanguagePicker } from "@/components/LanguagePicker";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { Mascot, type MascotName } from "@/components/mascots/Mascot";

const FEATURES: Array<{ icon: typeof CalendarHeart; n: 1 | 2 | 3 | 4; tint: string; mascot: MascotName }> = [
  { icon: CalendarHeart, n: 1, tint: "bg-primary-tint", mascot: "coco" },
  { icon: ClipboardList, n: 2, tint: "bg-mint-tint", mascot: "mochi" },
  { icon: Camera, n: 3, tint: "bg-coral-tint", mascot: "biscuit" },
  { icon: ShieldCheck, n: 4, tint: "bg-sky-tint", mascot: "luna" },
];

/** Public landing page (ADR 0003): warm, illustrated, honest about what the product does today. */
export default async function Landing() {
  const user = await getSessionUser();
  const t = await getTranslations("landing");
  const common = await getTranslations("common");
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Brand />
        <nav className="flex items-center gap-1 sm:gap-2">
          <LanguagePicker compact />
          {user ? (
            <Link href="/home" className={buttonVariants({ size: "sm" })}>
              {t("open")}
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                {common("signIn")}
              </Link>
              <Link href="/signup" className={buttonVariants({ size: "sm" })}>
                {t("getStarted")}
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="main">
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pt-8 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div aria-hidden className="absolute -top-20 -right-40 -z-10 size-[560px] rounded-full bg-primary-tint opacity-70 blur-3xl" />
          <div aria-hidden className="absolute bottom-0 -left-40 -z-10 size-[420px] rounded-full bg-coral-tint opacity-80 blur-3xl" />
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-butter-tint px-3 py-1 text-sm font-bold text-ink">{t("eyebrow")}</p>
            <h1 className="mt-5 font-display text-5xl leading-[1.02] font-bold text-ink sm:text-7xl">
              {t("heroTop")}
              <br />
              <span className="text-primary-text">{t("heroBottom")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{t("heroBody")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={user ? "/home" : "/signup"} className={buttonVariants({ size: "lg" })}>
                {user ? t("open") : t("freeTrial")}
              </Link>
              {user ? null : (
                <Link href="/me" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  {t("lookAround")}
                </Link>
              )}
            </div>
          </div>
          <div aria-hidden className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4">
            <div className="col-span-2 flex justify-center rounded-[32px] bg-primary-tint p-6 shadow-[var(--shadow-card)]">
              <Mascot name="coco" mood="excited" pose="wave" className="w-56 animate-bob" />
            </div>
            <div className="flex justify-center rounded-[28px] bg-mint-tint p-4 shadow-[var(--shadow-card)]">
              <Mascot name="mochi" mood="happy" className="w-32" />
            </div>
            <div className="flex justify-center rounded-[28px] bg-coral-tint p-4 shadow-[var(--shadow-card)]">
              <Mascot name="biscuit" mood="excited" className="w-32" />
            </div>
          </div>
        </section>

        <section aria-labelledby="features" className="mx-auto max-w-6xl px-6 pb-20">
          <h2 id="features" className="font-display text-3xl font-bold text-ink sm:text-4xl">
            {t("featuresTitle")}
          </h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <li key={f.n} className={`lift relative overflow-hidden rounded-[var(--radius-card)] ${f.tint} p-6 pb-20`}>
                <f.icon className="size-7 text-ink" aria-hidden />
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{t(`f${f.n}Title`)}</h3>
                <p className="mt-1 text-sm text-ink/80">{t(`f${f.n}Body`)}</p>
                <Mascot name={f.mascot} pose="peek" mood="curious" className="absolute -right-4 -bottom-6 w-24 opacity-90" />
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-4 mb-16 rounded-[40px] bg-ink px-6 py-14 text-white sm:mx-6">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <Mascot name="luna" mood="proud" className="w-36 shrink-0" />
            <div>
              <h2 className="font-display text-3xl font-bold">{t("calmerTitle")}</h2>
              <p className="mt-2 max-w-xl text-ink-text">{t("calmerBody")}</p>
            </div>
            <Link href={user ? "/home" : "/signup"} className={`${buttonVariants({ variant: "coral", size: "lg" })} sm:ml-auto`}>
              {user ? t("open") : t("getStartedFree")}
            </Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>{t("footer")}</p>
        <LegalLinks />
      </footer>
    </div>
  );
}
