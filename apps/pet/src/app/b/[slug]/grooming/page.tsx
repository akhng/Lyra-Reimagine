import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Camera, Scissors } from "lucide-react";
import Link from "next/link";
import { EmptyState, buttonVariants } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { PageHeader } from "@/components/PageHeader";
import { recentGrooms } from "@/features/grooming/queries";
import { listTeam } from "@/features/team/queries";
import { DAY } from "@/i18n/dates";
import { Mascot } from "@/components/mascots/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("groom"))("title") };
}

export default async function GroomingRecords({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business } = await requireBusiness(slug);
  const [rows, team] = await Promise.all([recentGrooms(business.id), listTeam(business.id)]);
  const [t, format] = await Promise.all([getTranslations("groom"), getFormatter()]);
  const day = (iso: string) => format.dateTime(new Date(`${iso}T00:00:00Z`), { ...DAY, timeZone: "UTC" });
  const groomer = (id: string | null) => team.find((m) => m.id === id)?.name;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <PageHeader title={t("title")} description={t("intro")} />
      {rows.length === 0 ? (
        <EmptyState art={<Mascot name="mochi" mood="curious" className="w-28" />} icon={<Scissors />} title={t("emptyTitle")} description={t("emptyBody")} action={<Link href={`/b/${slug}/pets`} className={buttonVariants()}>{t("goPets")}</Link>} />
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/b/${slug}/pets/${r.pet_id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-surface-2">
                <span className="w-28 shrink-0 text-sm font-medium tabular">{day(r.groomed_on)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.pets.name} <span className="font-normal text-muted">· {r.pets.customers.first_name} {r.pets.customers.last_name ?? ""}</span></span>
                  <span className="block truncate text-sm text-muted">{[r.services_summary, groomer(r.groomer_id)].filter(Boolean).join(" · ") || t("noServices")}</span>
                </span>
                {r.grooming_photos.length ? <span className="inline-flex items-center gap-1 text-sm text-muted"><Camera className="size-4" aria-hidden /> <span aria-hidden>{r.grooming_photos.length}</span><span className="sr-only">{t("photos", { count: r.grooming_photos.length })}</span></span> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
