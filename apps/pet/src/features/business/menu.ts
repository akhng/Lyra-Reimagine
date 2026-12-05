/**
 * Which staff menu sections a role sees. Groomers get only what their day needs (their calendar,
 * messages, the shift board, pets and grooming records); the pages they'd only be able to read
 * are left out of the menu so the app doesn't look like it gives them the owner's controls.
 * The pages themselves still check permissions (roles.ts) and the database enforces RLS.
 */
export const MENU_SECTIONS = ["dashboard", "calendar", "requests", "messages", "shifts", "customers", "pets", "grooming", "services", "waitlist", "reviews", "payments", "settings"] as const;
export type MenuSection = (typeof MENU_SECTIONS)[number];

const GROOMER: readonly MenuSection[] = ["dashboard", "calendar", "messages", "shifts", "pets", "grooming"];

export function menuFor(role: string): readonly MenuSection[] {
  if (role === "owner" || role === "manager") return MENU_SECTIONS;
  if (role === "groomer") return GROOMER;
  return MENU_SECTIONS.filter((s) => s !== "payments");
}
