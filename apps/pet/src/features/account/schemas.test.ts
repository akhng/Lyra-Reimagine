import { describe, expect, it } from "vitest";
import { confirmsEmail, deletionSummarySchema } from "./schemas";

const summary = (soleOwnerOf: string[]) => ({ soleOwnerOf, staffOf: 0, cancels: 0, staying: [] });

describe("account deletion (ADR 0009)", () => {
  it("confirms only with the account's own email", () => {
    expect(confirmsEmail("  Sam@Example.test ", "sam@example.test")).toBe(true);
    expect(confirmsEmail("someone@example.test", "sam@example.test")).toBe(false);
    expect(confirmsEmail("", "")).toBe(false);
  });

  it("rejects a malformed summary", () => {
    expect(deletionSummarySchema.safeParse(summary(["Paws"])).success).toBe(true);
    expect(deletionSummarySchema.safeParse({ soleOwnerOf: [], cancels: -1 }).success).toBe(false);
  });
});
