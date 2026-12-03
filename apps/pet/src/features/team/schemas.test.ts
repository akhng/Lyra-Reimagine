import { describe, expect, it } from "vitest";
import { inviteSchema, invitationPreviewSchema, maskEmail } from "./schemas";

describe("inviteSchema", () => {
  it("accepts an email, a role and an optional name", () => {
    expect(inviteSchema.parse({ email: "gia@example.com", role: "groomer", displayName: " Gia " })).toEqual({ email: "gia@example.com", role: "groomer", displayName: "Gia" });
  });
  it("rejects a bad email or an unknown role", () => {
    expect(inviteSchema.safeParse({ email: "nope", role: "groomer" }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: "gia@example.com", role: "admin" }).success).toBe(false);
  });
});

describe("invitationPreviewSchema", () => {
  it("parses what the database returns", () => {
    const p = invitationPreviewSchema.parse({ businessName: "Paws", role: "groomer", email: "g@example.com", inviterName: "Olive", expiresAt: "2026-12-10T00:00:00Z", status: "pending" });
    expect(p.status).toBe("pending");
  });
});

describe("maskEmail", () => {
  it("keeps the first letter and the domain", () => {
    expect(maskEmail("sam@example.com")).toBe("s***@example.com");
  });
});
