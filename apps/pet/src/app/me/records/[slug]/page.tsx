import type { Metadata } from "next";
import { Card, CardTitle } from "@lyra/ui";
import { requireClosedBusiness } from "@lyra/platform/tenancy/context";
import { PageHeader } from "@/components/PageHeader";
import { MonthStatement } from "@/components/payments/MonthStatement";
import { monthPayments, platformDetails } from "@/features/payments/queries";
import { nowMs } from "@/features/scheduling/time";

export const metadata: Metadata = { title: "Business records" };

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
  const closedOn = business.closedAt ? new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: business.timezone }).format(new Date(business.closedAt)) : null;
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={`${business.name} records`} description={closedOn ? `Closed on ${closedOn}.` : "Closed."} back={{ href: "/me/account", label: "Your account" }} />
      {sp.closed === "1" ? (
        <p role="status" className="rounded-[var(--radius-control)] border border-success/40 bg-success-tint px-4 py-3 text-sm text-text">
          {business.name} is closed. We&apos;re letting customers with upcoming bookings know, and refunding anyone who paid.
        </p>
      ) : null}
      <Card className="flex flex-col gap-2">
        <CardTitle>Keep what you need</CardTitle>
        <p className="text-sm text-ink">Your monthly statements and Lyra Pet tax invoices stay here for as long as your account does. Businesses generally need to keep tax records for five years, so save or print the months you need before deleting your account.</p>
      </Card>
      <MonthStatement business={business} month={month} thisMonth={thisMonth} rows={rows} platform={platformDetails()} />
    </div>
  );
}
