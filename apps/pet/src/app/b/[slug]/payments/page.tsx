import type { Metadata } from "next";
import { Badge, Card, CardDescription, CardTitle } from "@lyra/ui";
import { logger } from "@lyra/platform/logger";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { PageHeader } from "@/components/PageHeader";
import { ConnectStripe } from "@/components/payments/ConnectStripe";
import { MonthStatement } from "@/components/payments/MonthStatement";
import { FEE_BPS, FREE_PERIOD_MONTHS, inFreePeriod } from "@/features/payments/fees";
import { feeFreeUntil, monthPayments, paymentAccount, platformDetails } from "@/features/payments/queries";
import { syncAccount } from "@/features/payments/service";
import { formatAud } from "@/features/services/pricing";
import { nowMs } from "@/features/scheduling/time";

export const metadata: Metadata = { title: "Manage Payments" };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Connect Stripe, see what Lyra Pet charges, and the monthly statement with a tax invoice for the service fee (issued once the month is over). */
export default async function PaymentsSettingsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ month?: string; returned?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { business, role } = await requireBusiness(slug);
  const canSee = role === "owner" || role === "manager";
  const { configured, account: saved } = await paymentAccount(business.id);
  let account = saved;
  if (canSee && account && !account.charges_enabled) {
    // Until Stripe enables charges, ask Stripe on every visit rather than relying on the return
    // redirect or the account.updated webhook alone: owners often finish onboarding in another
    // tab or in Stripe's dashboard, and a missed webhook would otherwise leave this stuck.
    try {
      // Use Stripe's answer directly: re-reading the row in this render would return the
      // memoised (identical) earlier request, i.e. the stale status.
      const fresh = await syncAccount(business.id, account.stripe_account_id);
      if (fresh) account = { ...account, charges_enabled: fresh.chargesEnabled, payouts_enabled: fresh.payoutsEnabled, details_submitted: fresh.detailsSubmitted };
    } catch (e) {
      logger.warn({ businessId: business.id, returned: sp.returned === "1", err: e instanceof Error ? e.message.slice(0, 80) : "unknown" }, "stripe account sync failed");
    }
  }
  const thisMonth = new Date(nowMs()).toISOString().slice(0, 7);
  const month = sp.month && MONTH.test(sp.month) ? sp.month : thisMonth;
  const rows = canSee ? await monthPayments(business.id, month) : [];
  const freeUntil = canSee ? await feeFreeUntil(business.id) : null;
  const isFree = inFreePeriod(freeUntil, nowMs());
  const freeUntilLabel = freeUntil ? new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: business.timezone }).format(new Date(freeUntil)) : null;
  const status = !account ? { label: "Not connected", tone: "neutral" as const } : account.charges_enabled ? { label: "Taking payments", tone: "success" as const } : account.details_submitted ? { label: "Stripe is reviewing", tone: "warning" as const } : { label: "Setup incomplete", tone: "warning" as const };

  if (!canSee) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <PageHeader title="Manage Payments" />
        <Card><p className="text-ink">Only owners and managers can see payments.</p></Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title="Manage Payments" description="Take payment in full when customers book through Lyra Pet." />

      <Card aria-labelledby="stripe-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle id="stripe-title">Stripe account</CardTitle>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <CardDescription>Payments go straight to your own Stripe account and are paid out to your bank by Stripe. Lyra Pet never holds your money or sees card details.</CardDescription>
        <div className="mt-4">
          {!configured ? (
            <p className="text-sm text-muted">Online payments aren&apos;t switched on for Lyra Pet yet. Customers keep paying at the salon.</p>
          ) : role !== "owner" ? (
            <p className="text-sm text-muted">{account?.charges_enabled ? "Customers pay when they book." : "Ask the business owner to connect Stripe."}</p>
          ) : account?.charges_enabled ? (
            <p className="text-sm text-ink">Customers pay when they book. Payouts {account.payouts_enabled ? "are on" : "start once Stripe has verified your bank details"}.</p>
          ) : account?.details_submitted ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-ink">You&apos;ve sent your details. Stripe switches on card payments once it has checked them, usually within minutes. If Stripe needs anything else, it asks on the next screen.</p>
              <ConnectStripe slug={slug} label="Check your Stripe details" />
            </div>
          ) : (
            <ConnectStripe slug={slug} label={account ? "Finish setting up Stripe" : "Connect Stripe"} />
          )}
        </div>
      </Card>

      <Card aria-labelledby="fees-title">
        <CardTitle id="fees-title">What Lyra Pet charges</CardTitle>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm text-ink">
          <li>Using Lyra Pet is free. There&apos;s no subscription.</li>
          {freeUntilLabel ? (
            <li className="font-semibold">
              {isFree ? `No service fee until ${freeUntilLabel}: your first ${FREE_PERIOD_MONTHS} months on Lyra Pet are free.` : `Your first ${FREE_PERIOD_MONTHS} months free ended on ${freeUntilLabel}.`}
            </li>
          ) : null}
          <li>
            {isFree ? "After that, a" : "A"} service fee of {FEE_BPS / 100}% (GST included) on bookings paid through the app, e.g. {formatAud(475)} on a {formatAud(9500)} groom.
          </li>
          <li>Stripe&apos;s card processing fees are charged to your Stripe account by Stripe.</li>
          <li>If you decline a request, it expires or the customer cancels, the customer is refunded in full and the service fee is returned to you.</li>
          <li>Appointments you book yourself, or paid at the salon, have no fee.</li>
        </ul>
      </Card>

      <MonthStatement business={business} month={month} thisMonth={thisMonth} rows={rows} platform={platformDetails()} />
    </div>
  );
}
