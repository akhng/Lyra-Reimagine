/** Sign-up or sign-in link that brings a guest back to `next` afterwards (ADR 0014). */
export function authHref(page: "signup" | "login", next: string): string {
  return `/${page}?next=${encodeURIComponent(next)}`;
}
