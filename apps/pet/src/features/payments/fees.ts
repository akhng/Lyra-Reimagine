/**
 * Lyra Pet's service fee (ADR 0004, ADR 0007): 5% of what the customer pays
 * through the app, GST included, with no fee during a salon's first
 * FREE_PERIOD_MONTHS. The database decides which rate applies
 * (service_fee_bps, fee_free_until) and record_checkout refuses any other;
 * these constants are for the maths and the wording.
 */
export const FEE_BPS = 500;
export const FREE_PERIOD_MONTHS = 3;

/** Service fee in cents at the given rate (the standard rate by default), rounded to the nearest cent. */
export function serviceFee(amountCents: number, bps: number = FEE_BPS): number {
  return Math.round((amountCents * bps) / 10_000);
}

/** Whether a salon is still inside its fee-free period at `nowMs`. */
export function inFreePeriod(freeUntil: string | null, nowMs: number): boolean {
  return freeUntil !== null && nowMs < Date.parse(freeUntil);
}

/** The GST inside a GST-inclusive amount (one eleventh), rounded to the cent. */
export function gstIncluded(amountCents: number): number {
  return Math.round(amountCents / 11);
}

/** Monthly statement totals from payment rows. */
export function statementTotals(rows: Array<{ amount_cents: number; fee_cents: number; status: string }>) {
  const paid = rows.filter((r) => r.status === "paid");
  const refunded = rows.filter((r) => r.status === "refunded" || r.status === "refund_due");
  const fees = paid.reduce((s, r) => s + r.fee_cents, 0);
  return { bookings: paid.length, gross: paid.reduce((s, r) => s + r.amount_cents, 0), fees, feesGst: gstIncluded(fees), refunds: refunded.length, refundedAmount: refunded.reduce((s, r) => s + r.amount_cents, 0) };
}
