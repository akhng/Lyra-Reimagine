import { describe, expect, it } from "vitest";
import { safeNextPath } from "@lyra/platform/auth/safe-redirect";
import { isAuthRoute, isGuestRoute, isProtectedRoute } from "./routes";

describe("routes", () => {
  it("protects the app and onboarding, not the landing or auth pages", () => {
    for (const p of ["/home", "/onboarding", "/b/paws", "/b/paws/settings"]) expect(isProtectedRoute(p), p).toBe(true);
    for (const p of ["/", "/login", "/signup", "/auth/callback", "/book/paws", "/bee"]) expect(isProtectedRoute(p), p).toBe(false);
    expect(isAuthRoute("/login")).toBe(true);
    expect(isAuthRoute("/b/x")).toBe(false);
  });
  it("lets guests look around the pet owner pages, but not their private ones", () => {
    for (const p of ["/me", "/me/book", "/me/bookings", "/me/salons", "/me/salons/paws", "/me/messages", "/me/rewards"]) {
      expect(isGuestRoute(p), p).toBe(true);
      expect(isProtectedRoute(p), p).toBe(false);
    }
    for (const p of ["/me/account", "/me/notifications", "/me/pets/new", "/me/pets/1", "/me/requests/1", "/me/messages/1", "/me/records/paws", "/me/salons/paws/x"]) {
      expect(isGuestRoute(p), p).toBe(false);
      expect(isProtectedRoute(p), p).toBe(true);
    }
  });
  it("only allows same-site paths after sign-in", () => {
    expect(safeNextPath("/b/paws?x=1")).toBe("/b/paws?x=1");
    for (const bad of ["//evil.example", "https://evil.example", "/\\evil", "javascript:alert(1)", null, ""]) expect(safeNextPath(bad)).toBe("/home");
  });
});
