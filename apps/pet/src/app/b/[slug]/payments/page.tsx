import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge, Card, CardDescription, CardTitle } from "@lyra/ui";
import { logger } from "@lyra/platform/logger";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { PageHeader } from "@/components/PageHeader";
import { ConnectStripe } from "@/components/payments/ConnectStripe";
import { MonthStatement } from "@/components/payments/MonthStatement";
import { FEE_BPS, FREE_PERIOD_MONTHS, MIN_FEE_CENTS, inFreePeriod } from "@/features/payments/fees";
import { feeFreeUntil, monthPayments, paymentAccount, platformDetails } from "@/features/payments/queries";
import { syncAccount } from "@/features/payments/service";
import { formatAud } from "@/features/services/pricing";
import { nowMs } from "@/features/scheduling/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("pay"))("title") };
}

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
  const [t, format] = await Promise.all([getTranslations("pay"), getFormatter()]);
  const freeUntilLabel = freeUntil ? format.dateTime(new Date(freeUntil), { day: "numeric", month: "long", year: "numeric", timeZone: business.timezone }) : null;
  const status = !account ? { label: t("status.none"), tone: "neutral" as const } : account.charges_enabled ? { label: t("status.live"), tone: "success" as const } : account.details_submitted ? { label: t("status.review"), tone: "warning" as const } : { label: t("status.incomplete"), tone: "warning" as const };

  if (!canSee) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <PageHeader title={t("title")} />
        <Card><p className="text-ink">{t("onlyManagers")}</p></Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro")} />

      <Card aria-labelledby="stripe-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle id="stripe-title">{t("stripe")}</CardTitle>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <CardDescription>{t("stripeHint")}</CardDescription>
        {!account?.charges_enabled ? <p className="mt-2 text-sm font-semibold text-ink">{t("marketplaceNeedsStripe")}</p> : null}
        <div className="mt-4">
          {!configured ? (
            <p className="text-sm text-muted">{t("notOn")}</p>
          ) : role !== "owner" ? (
            <p className="text-sm text-muted">{account?.charges_enabled ? t("paysOnBooking") : t("askOwner")}</p>
          ) : account?.charges_enabled ? (
            <p className="text-sm text-ink">{account.payouts_enabled ? t("payoutsOn") : t("payoutsPending")}</p>
          ) : account?.details_submitted ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-ink">{t("submitted")}</p>
              <ConnectStripe slug={slug} label={t("check")} />
            </div>
          ) : (
            <ConnectStripe slug={slug} label={account ? t("finish") : t("connect")} />
          )}
        </div>
      </Card>

      <Card aria-labelledby="fees-title">
        <CardTitle id="fees-title">{t("fees")}</CardTitle>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm text-ink">
          <li>{t("free")}</li>
          {freeUntilLabel ? (
            <li className="font-semibold">
              {isFree ? t("freeUntil", { date: freeUntilLabel, months: FREE_PERIOD_MONTHS }) : t("freeEnded", { date: freeUntilLabel, months: FREE_PERIOD_MONTHS })}
            </li>
          ) : null}
          <li>
            {t(isFree ? "feeAfter" : "fee", { percent: FEE_BPS / 100, min: formatAud(MIN_FEE_CENTS), fee: formatAud(475), price: formatAud(9500) })}
          </li>
          <li>{t("stripeFees")}</li>
          <li>{t("refunds")}</li>
          <li>{t("ownBookings")}</li>
        </ul>
      </Card>

      <MonthStatement business={business} month={month} thisMonth={thisMonth} rows={rows} platform={platformDetails()} />
    </div>
  );
}
