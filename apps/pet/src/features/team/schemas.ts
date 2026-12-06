import { z } from "zod";
import { ROLES } from "@lyra/platform/tenancy/roles";

/** Staff invitations and team management (ADR 0012). The database re-checks everything. */
export const inviteSchema = z.object({
  email: z.email("validEmailField").max(254),
  role: z.enum(ROLES, "chooseRole"),
  displayName: z.string().trim().max(80, "keepNameUnder80").optional(),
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

export type RoleOption = (typeof ROLES)[number];

export const TEAM_ERRORS: Record<string, string> = {
  not_found: "isntAvailableAnyMore",
  owner_only: "onlyOwnerInviteChange",
  invalid_email: "validEmail",
  already_member: "personAlreadyTeam",
  rate_limited: "youveSentLotInvitations",
  no_longer_pending: "invitationHasAlreadyBeen",
  not_yourself: "cantChangeRemoveYourself",
  expired: "invitationHasExpiredAsk",
  wrong_account: "invitationDifferentEmailAddress",
  email_unverified: "confirmEmailAddressFirst",
};

/** "s***@example.com": enough to recognise the address without showing all of it. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}***@${domain}`;
}
