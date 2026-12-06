"use server";
import { tx, fieldText } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@lyra/platform/auth/session";
import { serverEnv } from "@lyra/platform/env";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { ROLES, can, canAssignRole } from "@lyra/platform/tenancy/roles";
import { getLocale } from "next-intl/server";
import { sendDirectEmail } from "@/features/email/service";
import { localeFromTag } from "@/i18n/locales";
import { text, type FormState } from "@/lib/form";
import { TEAM_ERRORS, inviteSchema } from "./schemas";
import { INVITE_TOKEN, hashInviteToken, newInviteToken } from "./tokens";

type Result = { ok: true } | { ok: false; error: string };
const fail = async (code: string | undefined): Promise<Result> => ({ ok: false, error: await tx(code && TEAM_ERRORS[code]) });
export type InviteState = (FormState & { link?: string; emailed?: boolean; email?: string }) | undefined;

/**
 * Invites someone (ADR 0012). The link is shown once to the person inviting, to share if the
 * email doesn't arrive; the database keeps only the token's hash. A re-invite replaces the link.
 */
export async function inviteAction(slug: string, _prev: InviteState, form: FormData): Promise<InviteState> {
  const { business, role, userId } = await requireBusiness(slug);
  if (!can(role, "team.manage")) return { error: await tx("onlyOwnersManagersInvite") };
  const parsed = inviteSchema.safeParse({ email: text(form, "email"), role: text(form, "role"), displayName: text(form, "displayName") || undefined });
  if (!parsed.success) return { fields: await fieldText(parsed.error.issues) };
  const v = parsed.data;
  if (!canAssignRole(role, v.role)) return { fields: { role: await tx(TEAM_ERRORS.owner_only) } };

  const { token, hash } = newInviteToken();
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("create_invitation", { p_business: business.id, p_email: v.email, p_role: v.role, p_display_name: v.displayName ?? "", p_token_hash: hash });
  if (error) {
    if (!TEAM_ERRORS[error.message]) logger.warn({ businessId: business.id, code: error.code }, "invitation failed");
    return { error: await tx(TEAM_ERRORS[error.message], "weCouldntSendInvitation") };
  }
  const link = `${serverEnv().APP_URL}/invite/${token}`;
  const { data: me } = await db.from("business_members").select("display_name").eq("business_id", business.id).eq("user_id", userId).maybeSingle();
  const emailed = await sendDirectEmail(v.email, "staff_invitation", { businessName: business.name, role: v.role, inviterName: me?.display_name ?? null, inviteUrl: link }, `invite-${hash.slice(0, 32)}`, localeFromTag(await getLocale()));
  logger.info({ businessId: business.id, emailed }, "invitation created");
  revalidatePath(`/b/${slug}/settings/team`);
  return { ok: true, link, emailed, email: v.email };
}

export async function revokeInvitationAction(slug: string, invitationId: string): Promise<Result> {
  const { role } = await requireBusiness(slug);
  if (!can(role, "team.manage") || !z.uuid().safeParse(invitationId).success) return fail("not_found");
  const { error } = await (await createSupabaseServerClient()).rpc("revoke_invitation", { p_id: invitationId });
  if (error) return fail(error.message);
  revalidatePath(`/b/${slug}/settings/team`);
  return { ok: true };
}

export async function setMemberRoleAction(slug: string, memberId: string, newRole: string): Promise<Result> {
  const { role } = await requireBusiness(slug);
  const parsed = z.object({ memberId: z.uuid(), role: z.enum(ROLES) }).safeParse({ memberId, role: newRole });
  if (!can(role, "team.manage") || !parsed.success) return fail("not_found");
  if (!canAssignRole(role, parsed.data.role)) return fail("owner_only");
  const { error } = await (await createSupabaseServerClient()).rpc("set_member_role", { p_member: parsed.data.memberId, p_role: parsed.data.role });
  if (error) return fail(error.message);
  revalidatePath(`/b/${slug}/settings/team`);
  revalidatePath(`/b/${slug}/settings`);
  return { ok: true };
}

export async function removeMemberAction(slug: string, memberId: string): Promise<Result> {
  const { role } = await requireBusiness(slug);
  if (!can(role, "team.manage") || !z.uuid().safeParse(memberId).success) return fail("not_found");
  const { error } = await (await createSupabaseServerClient()).rpc("remove_member", { p_member: memberId });
  if (error) return fail(error.message);
  revalidatePath(`/b/${slug}/settings/team`);
  revalidatePath(`/b/${slug}/settings`);
  return { ok: true };
}

/** Joins the business from an invite link. The database checks the signed-in email matches. */
export async function acceptInvitationAction(token: string, _prev: FormState, _form: FormData): Promise<FormState> {
  await requireUser();
  if (!INVITE_TOKEN.test(token)) return { error: await tx(TEAM_ERRORS.not_found) };
  const { data, error } = await (await createSupabaseServerClient()).rpc("accept_invitation", { p_token_hash: hashInviteToken(token) });
  if (error || typeof data !== "string") {
    if (error && !TEAM_ERRORS[error.message]) logger.warn({ code: error.code }, "invitation accept failed");
    return { error: await tx(error && TEAM_ERRORS[error.message], "weCouldntAddTeam") };
  }
  redirect(`/b/${data}`);
}
