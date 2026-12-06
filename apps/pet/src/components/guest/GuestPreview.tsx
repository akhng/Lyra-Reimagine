import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge, buttonVariants } from "@lyra/ui";
import { Mascot, type MascotName } from "../mascots/Mascot";
import { PageHeader } from "../PageHeader";
import { authHref } from "./auth-href";

/**
 * What a signed-out guest sees on a page that holds their own data (ADR 0014):
 * what the page is for, one clearly labelled example, and a way to sign up
 * that brings them back here.
 */
export function GuestPreview({ title, description, next, mascot, example, points }: {
  title: string;
  description: string;
  next: string;
  mascot: MascotName;
  example: { icon: LucideIcon; title: string; body: string; tint: string };
  points: string[];
}) {
  const t = useTranslations();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={title} description={description} back={{ href: "/me", label: t("common.home") }} />
      <section aria-label={t("common.example")} className="relative overflow-hidden rounded-[32px] bg-glow p-6 sm:p-8">
        <div className={`relative z-10 flex max-w-md items-start gap-4 rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] ${example.tint}`}>
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface/80 text-ink">
            <example.icon className="size-6" aria-hidden />
          </span>
          <span className="min-w-0">
            <Badge>{t("common.example")}</Badge>
            <span className="mt-1 block font-display text-lg font-semibold text-ink">{example.title}</span>
            <span className="block text-sm text-ink/80">{example.body}</span>
          </span>
        </div>
        <Mascot name={mascot} mood="happy" pose="peek" className="absolute -right-2 -bottom-4 hidden w-32 sm:block" />
      </section>
      <section aria-labelledby="guest-points" className="flex flex-col gap-3">
        <h2 id="guest-points" className="font-display text-xl font-semibold text-ink">
          {t("guest.preview.withAccount")}
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-ink">
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link href={authHref("signup", next)} className={buttonVariants()}>
            {t("common.createFreeAccount")}
          </Link>
          <Link href="/me/salons" className={buttonVariants({ variant: "secondary" })}>
            {t("common.browseSalons")}
          </Link>
        </div>
      </section>
    </div>
  );
}
