import { describe, expect, it } from "vitest";
import { authHref } from "./auth-href";

describe("authHref", () => {
  it("brings the guest back to the page they were on", () => {
    expect(authHref("signup", "/me/book?salon=paws")).toBe("/signup?next=%2Fme%2Fbook%3Fsalon%3Dpaws");
    expect(authHref("login", "/me")).toBe("/login?next=%2Fme");
  });
});
