import { z } from "zod";
import { ROLES } from "@lyra/platform/tenancy/roles";

/** Staff invitations and team management (ADR 0012). The database re-checks everything. */
export const inviteSchema = z.object({
  email: z.email("Enter a valid email address").max(254),
  role: z.enum(ROLES, "Choose a role"),
  displayName: z.string().trim().max(80, "Keep the name under 80 characters").optional(),
});

export const invitationPreviewSchema = z.object({
  businessName: z.string(),
  role: z.enum(ROLES),
  email: z.string(),
  inviterName: z.string().nullable(),
  expiresAt: z.string(),
  status: z.enum(["pending", "accepted", "revoked", "expired", "closed"]),
});
export type InvitationPreview = z.infer<typeof invitationPreviewSchema>;

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = { owner: "Owner", manager: "Manager", receptionist: "Front desk", groomer: "Groomer" };
export const ROLE_DESCRIPTIONS: Record<(typeof ROLES)[number], string> = {
  owner: "Everything, including payments, closing the business and managing owners.",
  manager: "Runs the business day to day: settings, team, customers and reports.",
  receptionist: "Bookings, requests, customers and payments.",
  groomer: "Their own calendar, the shift board and pet care notes. No customer contact details.",
};

export const TEAM_ERRORS: Record<string, string> = {
  not_found: "That isn't available any more. Refresh the page and try again.",
  owner_only: "Only an owner can invite, change or remove owners.",
  invalid_email: "Enter a valid email address.",
  already_member: "That person is already on your team.",
  rate_limited: "You've sent a lot of invitations today. Please try again tomorrow.",
  no_longer_pending: "That invitation has already been used or cancelled.",
  not_yourself: "You can't change or remove yourself. Ask another owner.",
  expired: "This invitation has expired. Ask for a new one.",
  wrong_account: "This invitation is for a different email address.",
  email_unverified: "Confirm your email address first, then open the invitation again.",
};

/** "s***@example.com": enough to recognise the address without showing all of it. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}***@${domain}`;
}
