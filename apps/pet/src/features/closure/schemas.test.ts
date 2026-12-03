import { describe, expect, it } from "vitest";
import { closureSummarySchema, confirmsName } from "./schemas";

describe("confirmsName", () => {
  it("accepts the name in any case, with spaces around it", () => {
    expect(confirmsName("  paws & co ", "Paws & Co")).toBe(true);
  });
  it("rejects anything else, including an empty answer", () => {
    expect(confirmsName("Paws", "Paws & Co")).toBe(false);
    expect(confirmsName("   ", "Paws & Co")).toBe(false);
  });
});

describe("closureSummarySchema", () => {
  it("parses the database summary", () => {
    const s = closureSummarySchema.parse({ requests: 2, refunds: 1, refundCents: 9000, staff: 3, toClose: 0, unlinked: [{ startsAt: "2026-12-10T00:00:00Z", customer: "Wendy Walker", pet: "Rex", phone: null, email: "w@example.test" }] });
    expect(s.unlinked[0]?.pet).toBe("Rex");
  });
  it("rejects a malformed summary", () => {
    expect(closureSummarySchema.safeParse({ requests: -1 }).success).toBe(false);
  });
});
