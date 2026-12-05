/**
 * Pet owner pages a signed-out guest can look around (ADR 0014). Each one
 * renders a guest version; anything that saves data or contacts a salon asks
 * them to sign up first.
 */
const GUEST_PAGES = ["/me", "/me/book", "/me/bookings", "/me/salons", "/me/messages", "/me/rewards"];

export function isGuestRoute(pathname: string): boolean {
  return GUEST_PAGES.includes(pathname) || /^\/me\/salons\/[^/]+$/.test(pathname);
}

/** Pages that need a signed-in user. Everything else (landing, auth, public booking, guest pages) is open. */
export function isProtectedRoute(pathname: string): boolean {
  if (isGuestRoute(pathname)) return false;
  return pathname === "/home" || pathname === "/onboarding" || pathname.startsWith("/onboarding/") || pathname.startsWith("/b/") || pathname === "/me" || pathname.startsWith("/me/");
}

/** Auth pages a signed-in user should skip. */
export function isAuthRoute(pathname: string): boolean {
  return pathname === "/login" || pathname === "/signup";
}
