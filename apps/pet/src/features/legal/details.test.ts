import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { isLegalDraft, LEGAL_REVIEW_COMPLETE } = await import("./details");

describe("isLegalDraft", () => {
  const complete = { name: "Lyra Pet Pty Ltd", abn: "51 824 753 556", contactEmail: "privacy@example.com" };

  it("is a draft while any operator detail is missing", () => {
    expect(isLegalDraft({ ...complete, name: null })).toBe(true);
    expect(isLegalDraft({ ...complete, abn: null })).toBe(true);
    expect(isLegalDraft({ ...complete, contactEmail: null })).toBe(true);
  });

  it("stays a draft with every detail until the legal review is recorded", () => {
    expect(isLegalDraft(complete)).toBe(!LEGAL_REVIEW_COMPLETE);
  });
});
