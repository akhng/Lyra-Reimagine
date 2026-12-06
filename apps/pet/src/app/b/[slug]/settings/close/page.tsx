import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { CloseBusinessForm } from "@/components/closure/CloseBusinessForm";
import { PageHeader } from "@/components/PageHeader";
import { closureSummary } from "@/features/closure/queries";
import { formatAud } from "@/features/services/pricing";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("closeBiz"))("title") };
}

/** Closing the business (ADR 0011): what happens, what to do first, then confirm. Owners only. */
export default async function CloseBusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [t, format] = await Promise.all([getTranslations("closeBiz"), getFormatter()]);
  const back = { href: `/b/${slug}/settings`, label: t("settings") };
  if (!can(role, "business.close")) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader title={t("title")} back={back} />
        <Card><p className="text-ink">{t("onlyOwner")}</p></Card>
      </div>
    );
  }
  const s = await closureSummary(business.id);
  const when = (iso: string) => format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: business.timezone });
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro", { name: business.name })} back={back} />

      <Card className="flex flex-col gap-3">
        <CardTitle>{t("what")}</CardTitle>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink">
          <li>{t("listing", { name: business.name })}</li>
          <li>
            {s.requests > 0 ? t("requests", { count: s.requests }) : t("noRequests")}
            {s.refunds > 0 ? t("refunds", { count: s.refunds, amount: formatAud(s.refundCents) }) : ""}
          </li>
          <li>{s.staff > 0 ? t("staff", { count: s.staff }) : t("noStaff")} {t("ownersKeep")}</li>
          <li>{t("records")}</li>
          <li>{t("noUndo")}</li>
        </ul>
      </Card>

      {s.unlinked.length > 0 ? (
        <Card className="flex flex-col gap-3" aria-labelledby="unlinked-title">
          <CardTitle id="unlinked-title">{t("tellTitle")}</CardTitle>
          <p className="text-sm text-muted">{t("tellBody")}</p>
          <ul className="divide-y divide-border text-sm">
            {s.unlinked.map((a) => (
              <li key={`${a.startsAt}-${a.customer}-${a.pet}`} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
                <span><span className="font-semibold">{a.customer}</span> · {a.pet} · <span className="tabular">{when(a.startsAt)}</span></span>
                <span className="text-muted">{[a.phone, a.email].filter(Boolean).join(" · ") || t("noContact")}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {s.toClose > 0 ? (
        <p role="note" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
          {t("toClose", { count: s.toClose })}
        </p>
      ) : null}

      <Card className="flex flex-col gap-4">
        <CardTitle>{t("closeName", { name: business.name })}</CardTitle>
        <CloseBusinessForm slug={slug} name={business.name} />
      </Card>
    </div>
  );
}
