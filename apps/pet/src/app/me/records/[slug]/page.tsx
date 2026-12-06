import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@lyra/ui";
import { requireClosedBusiness } from "@lyra/platform/tenancy/context";
import { PageHeader } from "@/components/PageHeader";
import { MonthStatement } from "@/components/payments/MonthStatement";
import { monthPayments, platformDetails } from "@/features/payments/queries";
import { nowMs } from "@/features/scheduling/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("closeBiz"))("recordsTitle") };
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** A closed business's records (ADR 0011), for its owners: monthly statements and tax invoices. */
export default async function ClosedBusinessRecordsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ month?: string; closed?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const business = await requireClosedBusiness(slug);
  const thisMonth = new Date(nowMs()).toISOString().slice(0, 7);
  // Start on the month it closed: the last month with activity.
  const closedMonth = business.closedAt ? new Date(business.closedAt).toISOString().slice(0, 7) : thisMonth;
  const month = sp.month && MONTH.test(sp.month) ? sp.month : closedMonth;
  const rows = await monthPayments(business.id, month);
  const [t, format] = await Promise.all([getTranslations("closeBiz"), getFormatter()]);
  const closedOn = business.closedAt ? format.dateTime(new Date(business.closedAt), { day: "numeric", month: "long", year: "numeric", timeZone: business.timezone }) : null;
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t("recordsName", { name: business.name })} description={closedOn ? t("closedOn", { date: closedOn }) : t("closed")} back={{ href: "/me/account", label: t("yourAccount") }} />
      {sp.closed === "1" ? (
        <p role="status" className="rounded-[var(--radius-control)] border border-success/40 bg-success-tint px-4 py-3 text-sm text-text">
          {t("nowClosed", { name: business.name })}
        </p>
      ) : null}
      <Card className="flex flex-col gap-2">
        <CardTitle>{t("keep")}</CardTitle>
        <p className="text-sm text-ink">{t("keepBody")}</p>
      </Card>
      <MonthStatement business={business} month={month} thisMonth={thisMonth} rows={rows} platform={platformDetails()} />
    </div>
  );
}
