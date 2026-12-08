import { describe, expect, it } from "vitest";
import { gstIncluded, inFreePeriod, serviceFee, statementTotals } from "./fees";

describe("service fee", () => {
  it("is 5% of the payment, GST included", () => {
    expect(serviceFee(9500)).toBe(475);
    expect(serviceFee(6550)).toBe(328);
    expect(gstIncluded(475)).toBe(43);
    expect(gstIncluded(1100)).toBe(100);
  });
  it("is at least $1.50, but never more than half the payment", () => {
    expect(serviceFee(3000)).toBe(150);
    expect(serviceFee(3100)).toBe(155);
    expect(serviceFee(250)).toBe(125);
    expect(serviceFee(100)).toBe(50);
    expect(serviceFee(1)).toBe(0);
  });
  it("is nothing at the free-period rate", () => {
    expect(serviceFee(100, 0)).toBe(0);
    expect(serviceFee(9500, 0)).toBe(0);
    expect(serviceFee(9500, 500)).toBe(475);
  });
  it("totals a month: refunded bookings carry no fee", () => {
    const t = statementTotals([
      { amount_cents: 9500, fee_cents: 475, status: "paid" },
      { amount_cents: 6500, fee_cents: 325, status: "paid" },
      { amount_cents: 9500, fee_cents: 475, status: "refunded" },
      { amount_cents: 4000, fee_cents: 200, status: "pending" },
    ]);
    expect(t).toEqual({ bookings: 2, gross: 16000, fees: 800, feesGst: 73, refunds: 1, refundedAmount: 9500 });
  });
});

describe("free first 3 months", () => {
  const until = "2027-03-03T00:46:00+00:00";
  it("applies until the end of the period, and not after", () => {
    expect(inFreePeriod(until, Date.parse("2027-03-03T00:45:59Z"))).toBe(true);
    expect(inFreePeriod(until, Date.parse("2027-03-03T00:46:00Z"))).toBe(false);
  });
  it("doesn't apply when the end date is unknown", () => {
    expect(inFreePeriod(null, 0)).toBe(false);
  });
});
