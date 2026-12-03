import { describe, expect, it } from "vitest";
import { formatIssueDate, invoiceIssueDate, invoiceIssued, nextMonth } from "./invoice";

describe("monthly tax invoice", () => {
  it("is issued on the 1st of the following month, across a year end", () => {
    expect(nextMonth("2026-11")).toBe("2026-12");
    expect(invoiceIssueDate("2026-12")).toBe("2027-01-01");
    expect(formatIssueDate(invoiceIssueDate("2026-12"))).toBe("1 January 2027");
  });

  it("is only issued once the month is over", () => {
    expect(invoiceIssued("2026-11", "2026-12")).toBe(true);
    expect(invoiceIssued("2026-12", "2026-12")).toBe(false);
  });

  it("rejects a malformed month", () => {
    expect(() => nextMonth("2026-13")).toThrow();
  });
});
