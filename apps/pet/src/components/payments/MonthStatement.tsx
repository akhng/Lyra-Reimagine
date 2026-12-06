import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { Card, CardTitle, cn } from "@lyra/ui";
import { FREE_PERIOD_MONTHS, statementTotals } from "@/features/payments/fees";
import { formatIssueDate, invoiceIssueDate, invoiceIssued } from "@/features/payments/invoice";
import { formatAud } from "@/features/services/pricing";
import { LEGAL_LANG } from "@/components/legal/legal-names";

type Row = { id: string; amount_cents: number; fee_cents: number; status: string; paid_at: string | null; created_at: string; petName: string };

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * A month's payments through Lyra Pet and the tax invoice for the service fee (issued once the
 * month is over). Used on Manage Payments and on a closed business's records (ADR 0011).
 * The statement is translated; the tax invoice stays in English, like other
 * legal and tax documents (ADR 0015).
 */
export function MonthStatement({ business, month, thisMonth, rows, platform }: {
  business: { name: string; slug: string; abn: string | null; timezone: string };
  month: string;
  thisMonth: string;
  rows: Row[];
  platform: { name: string | null; abn: string | null };
}) {
  const tr = useTranslations("pay");
  const format = useFormatter();
  const t = statementTotals(rows);
  const issued = invoiceIssued(month, thisMonth);
  const issueDate = formatIssueDate(invoiceIssueDate(month));
  const monthDate = new Date(`${month}-01T00:00:00Z`);
  const monthLabel = format.dateTime(monthDate, { month: "long", year: "numeric", timeZone: "UTC" });
  const invoiceMonth = new Intl.DateTimeFormat(LEGAL_LANG, { month: "long", year: "numeric", timeZone: "UTC" }).format(monthDate);
  const day = (iso: string | null) => (iso ? format.dateTime(new Date(iso), { day: "numeric", month: "short", timeZone: business.timezone }) : "—");
  return (
    <>
        <Card aria-labelledby="statement-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle id="statement-title">{tr("statement", { month: monthLabel })}</CardTitle>
            <nav aria-label={tr("statementMonth")} className="flex gap-2 text-sm font-semibold">
              <Link className="rounded-full px-3 py-2 text-primary-text underline-offset-4 hover:underline" href={`?month=${shiftMonth(month, -1)}`}>{tr("prevMonth")}</Link>
              {month < thisMonth ? <Link className="rounded-full px-3 py-2 text-primary-text underline-offset-4 hover:underline" href={`?month=${shiftMonth(month, 1)}`}>{tr("nextMonth")}</Link> : null}
            </nav>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [tr("paidBookings"), String(t.bookings)],
              [tr("customersPaid"), formatAud(t.gross)],
              [tr("lyraFees"), formatAud(t.fees)],
              [tr("refunded"), tr("refundedValue", { amount: formatAud(t.refundedAmount), count: t.refunds })],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-surface-2 px-4 py-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-display text-xl font-bold text-ink tabular">{v}</dd>
              </div>
            ))}
          </dl>
          {rows.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{tr("paymentsIn", { month: monthLabel })}</caption>
                <thead className="text-xs text-muted">
                  <tr><th className="py-2 pr-3 font-semibold">{tr("date")}</th><th className="py-2 pr-3 font-semibold">{tr("pet")}</th><th className="py-2 pr-3 font-semibold">{tr("statusCol")}</th><th className="py-2 pr-3 text-right font-semibold">{tr("paid")}</th><th className="py-2 text-right font-semibold">{tr("feeCol")}</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 pr-3 tabular">{day(p.paid_at ?? p.created_at)}</td>
                      <td className="py-2 pr-3">{p.petName}</td>
                      <td className="py-2 pr-3">{p.status === "paid" ? tr("paid") : tr("refunded")}</td>
                      <td className="py-2 pr-3 text-right tabular">{formatAud(p.amount_cents)}</td>
                      <td className={cn("py-2 text-right tabular", p.status !== "paid" && "text-muted line-through")}>{formatAud(p.fee_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">{tr("noPayments", { month: monthLabel })}</p>
          )}
        </Card>

        <Card aria-labelledby="invoice-title">
          <p className="mb-2 text-xs text-muted">{tr("invoiceEnglish")}</p>
          <div lang={LEGAL_LANG}>
          <CardTitle id="invoice-title">{issued ? "Tax invoice" : "Fees so far"} · {invoiceMonth}</CardTitle>
          {!platform.name || !platform.abn ? (
            <p className="mt-3 rounded-2xl bg-butter-tint p-4 text-sm font-semibold text-ink">Tax invoices appear here once Lyra Pet&apos;s business details are set up.</p>
          ) : issued && t.fees === 0 ? (
            <p className="mt-3 text-sm text-muted">No Lyra Pet service fees in {invoiceMonth}, so there&apos;s no tax invoice.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-3 text-sm text-ink">
              {issued ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <p><span className="block text-xs text-muted">From</span><span className="font-semibold">{platform.name}</span><br />ABN {platform.abn}</p>
                    <p><span className="block text-xs text-muted">To</span><span className="font-semibold">{business.name}</span>{business.abn ? <><br />ABN {business.abn}</> : null}</p>
                  </div>
                  <dl className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
                    <div><dt className="text-muted">Invoice number</dt><dd className="font-semibold">{business.slug.toUpperCase()}-{month.replace("-", "")}</dd></div>
                    <div><dt className="text-muted">Date of issue</dt><dd className="font-semibold">{issueDate}</dd></div>
                    <div><dt className="text-muted">For services in</dt><dd className="font-semibold">{invoiceMonth}</dd></div>
                  </dl>
                </>
              ) : null}
              <table className="w-full text-left">
                <caption className="sr-only">Service fees</caption>
                <tbody className="divide-y divide-border">
                  <tr><th scope="row" className="py-2 font-normal">Lyra Pet service fees, {t.bookings} paid booking{t.bookings === 1 ? "" : "s"}</th><td className="py-2 text-right tabular">{formatAud(t.fees)}</td></tr>
                  <tr><th scope="row" className="py-2 font-normal text-muted">Includes GST of</th><td className="py-2 text-right tabular text-muted">{formatAud(t.feesGst)}</td></tr>
                  <tr><th scope="row" className="py-2 font-bold">{issued ? "Total (GST inclusive)" : "Total so far (GST inclusive)"}</th><td className="py-2 text-right font-bold tabular">{formatAud(t.fees)}</td></tr>
                </tbody>
              </table>
              {issued ? null : <p className="text-sm text-ink">Your tax invoice for {invoiceMonth} is issued on {issueDate}, once the month&apos;s fees are final.</p>}
              <p className="text-xs text-muted">Fees were deducted from each payment by Stripe, so nothing is owing. Refunded bookings are excluded, and bookings paid during your first {FREE_PERIOD_MONTHS} months have no fee.</p>
            </div>
          )}
          </div>
        </Card>
    </>
  );
}
