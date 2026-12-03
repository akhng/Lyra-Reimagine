import "server-only";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { invitationPreviewSchema, type InvitationPreview } from "./schemas";

export type PendingInvitation = { id: string; email: string; role: string; displayName: string | null; expiresAt: string; expired: boolean };

/** Invitations not yet used or cancelled (RLS: owners and managers only). */
export async function pendingInvitations(businessId: string, nowMs: number): Promise<PendingInvitation[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.from("business_invitations").select("id, email, role, display_name, expires_at").eq("business_id", businessId).is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false });
  if (error) throw new Error("invitations query failed");
  return (data ?? []).map((i) => ({ id: i.id, email: i.email, role: i.role, displayName: i.display_name, expiresAt: i.expires_at, expired: Date.parse(i.expires_at) <= nowMs }));
}

/** What an invite link is for, or null for an unknown link. Works signed out. */
export async function invitationPreview(tokenHash: string): Promise<InvitationPreview | null> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("invitation_preview", { p_token_hash: tokenHash });
  if (error || !data) return null;
  return invitationPreviewSchema.parse(data);
}

export type ManagedMember = { id: string; name: string; role: string; userId: string };

/** Active members who can sign in, for the team page. */
export async function activeMembers(businessId: string): Promise<ManagedMember[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.from("business_members").select("id, display_name, role, user_id").eq("business_id", businessId).eq("status", "active").not("user_id", "is", null).order("created_at");
  if (error) throw new Error("team query failed");
  return (data ?? []).flatMap((m) => (m.user_id ? [{ id: m.id, name: m.display_name ?? "Team member", role: m.role, userId: m.user_id }] : []));
}
