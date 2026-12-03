import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/platform/src/database";
import { NED, adminClient, anonClient, newUser, signedIn } from "./helpers";

/**
 * Staff invitations and team management (ADR 0012): owners and managers invite by email; only
 * the invited address can join; links expire and can be cancelled; only owners touch owners;
 * nobody changes their own membership, so a business always keeps an owner.
 */
type Db = SupabaseClient<Database>;
const admin = adminClient();
const users: string[] = [];
let biz = "";
let slug = "";
let owner: Db;
let manager: Db;
let managerMember = "";

const token = () => {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: createHash("sha256").update(raw).digest("hex") };
};

async function person(prefix: string) {
  const u = await newUser(prefix);
  users.push(u.id);
  return { ...u, db: await signedIn(u) };
}

beforeAll(async () => {
  const o = await person("team-owner");
  const m = await person("team-manager");
  slug = `team-${Date.now() % 1e8}`;
  biz = (await admin.from("businesses").insert({ name: "Team Test Grooming", slug, created_by: o.id }).select("id").single()).data?.id ?? "";
  const rows = (await admin.from("business_members").insert([{ business_id: biz, user_id: o.id, role: "owner", display_name: "Olive" }, { business_id: biz, user_id: m.id, role: "manager", display_name: "Max" }]).select("id, role")).data ?? [];
  managerMember = rows.find((r) => r.role === "manager")?.id ?? "";
  owner = o.db;
  manager = m.db;
});

afterAll(async () => {
  await admin.from("businesses").delete().eq("id", biz);
  for (const id of users) await admin.auth.admin.deleteUser(id);
});

describe("inviting and joining", () => {
  it("lets the invited person join with the role they were given, once", async () => {
    const g = await person("team-groomer");
    const t = token();
    const id = (await manager.rpc("create_invitation", { p_business: biz, p_email: g.email.toUpperCase(), p_role: "groomer", p_display_name: "Gia", p_token_hash: t.hash })).data;
    expect(id).toBeTruthy();
    // The link shows what it's for to anyone holding it; the business sees the invite but never the hash.
    expect((await anonClient().rpc("invitation_preview", { p_token_hash: t.hash })).data).toMatchObject({ businessName: "Team Test Grooming", role: "groomer", email: g.email, inviterName: "Max", status: "pending" });
    expect((await owner.from("business_invitations").select("email, role").eq("business_id", biz)).data).toEqual([{ email: g.email, role: "groomer" }]);
    expect((await owner.from("business_invitations").select("token_hash" as "email").eq("business_id", biz)).error).not.toBeNull();

    expect((await g.db.rpc("accept_invitation", { p_token_hash: t.hash })).data).toBe(slug);
    expect((await admin.from("business_members").select("role, status, display_name").eq("business_id", biz).eq("user_id", g.id).single()).data).toEqual({ role: "groomer", status: "active", display_name: "Gia" });
    expect((await anonClient().rpc("invitation_preview", { p_token_hash: t.hash })).data).toMatchObject({ status: "accepted" });
    expect((await g.db.rpc("accept_invitation", { p_token_hash: t.hash })).error?.message).toContain("no_longer_pending");
    // The inviter hears about it.
    expect((await admin.from("notifications").select("kind").eq("business_id", biz).eq("kind", "invitation_accepted")).data).toHaveLength(1);
    // Already on the team: no second invite.
    expect((await owner.rpc("create_invitation", { p_business: biz, p_email: g.email, p_role: "groomer", p_display_name: "", p_token_hash: token().hash })).error?.message).toContain("already_member");
  });

  it("only works for the invited address, before it expires, and until it's cancelled or replaced", async () => {
    const invitee = await person("team-invitee");
    const stranger = await person("team-stranger");
    const first = token();
    await owner.rpc("create_invitation", { p_business: biz, p_email: invitee.email, p_role: "receptionist", p_display_name: "", p_token_hash: first.hash });
    expect((await stranger.db.rpc("accept_invitation", { p_token_hash: first.hash })).error?.message).toContain("wrong_account");
    expect((await anonClient().rpc("accept_invitation", { p_token_hash: first.hash })).error).not.toBeNull();

    // Re-inviting replaces the old link.
    const second = token();
    await owner.rpc("create_invitation", { p_business: biz, p_email: invitee.email, p_role: "receptionist", p_display_name: "", p_token_hash: second.hash });
    expect((await anonClient().rpc("invitation_preview", { p_token_hash: first.hash })).data).toMatchObject({ status: "revoked" });
    expect((await invitee.db.rpc("accept_invitation", { p_token_hash: first.hash })).error?.message).toContain("no_longer_pending");

    await admin.from("business_invitations").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("token_hash", second.hash);
    expect((await anonClient().rpc("invitation_preview", { p_token_hash: second.hash })).data).toMatchObject({ status: "expired" });
    expect((await invitee.db.rpc("accept_invitation", { p_token_hash: second.hash })).error?.message).toContain("expired");

    const third = token();
    const id = (await owner.rpc("create_invitation", { p_business: biz, p_email: invitee.email, p_role: "receptionist", p_display_name: "", p_token_hash: third.hash })).data as string;
    expect((await owner.rpc("revoke_invitation", { p_id: id })).error).toBeNull();
    expect((await invitee.db.rpc("accept_invitation", { p_token_hash: third.hash })).error?.message).toContain("no_longer_pending");
    expect((await anonClient().rpc("invitation_preview", { p_token_hash: token().hash })).data).toBeNull();
  });

  it("keeps invitations to owners, managers and staff of the business", async () => {
    expect((await manager.rpc("create_invitation", { p_business: biz, p_email: "new-owner@example.test", p_role: "owner", p_display_name: "", p_token_hash: token().hash })).error?.message).toContain("owner_only");
    const ned = await signedIn(NED);
    expect((await ned.rpc("create_invitation", { p_business: biz, p_email: "x@example.test", p_role: "groomer", p_display_name: "", p_token_hash: token().hash })).error).not.toBeNull();
    expect((await ned.from("business_invitations").select("id").eq("business_id", biz)).data).toEqual([]);
    expect((await owner.rpc("create_invitation", { p_business: biz, p_email: "not-an-email", p_role: "groomer", p_display_name: "", p_token_hash: token().hash })).error?.message).toContain("invalid_email");
    expect((await owner.from("business_invitations").insert({ business_id: biz, email: "y@example.test", role: "owner", token_hash: token().hash } as never)).error).not.toBeNull();
  });
});

describe("managing the team", () => {
  it("changes roles and removes people within the rules, and a removed person can come back", async () => {
    const r = await person("team-reception");
    const t = token();
    await owner.rpc("create_invitation", { p_business: biz, p_email: r.email, p_role: "receptionist", p_display_name: "Rae", p_token_hash: t.hash });
    await r.db.rpc("accept_invitation", { p_token_hash: t.hash });
    const member = (await admin.from("business_members").select("id").eq("business_id", biz).eq("user_id", r.id).single()).data?.id ?? "";
    const ownerMember = (await admin.from("business_members").select("id").eq("business_id", biz).eq("role", "owner").single()).data?.id ?? "";

    expect((await manager.rpc("set_member_role", { p_member: member, p_role: "groomer" })).error).toBeNull();
    expect((await manager.rpc("set_member_role", { p_member: member, p_role: "owner" })).error?.message).toContain("owner_only");
    expect((await manager.rpc("set_member_role", { p_member: ownerMember, p_role: "groomer" })).error?.message).toContain("owner_only");
    expect((await manager.rpc("remove_member", { p_member: ownerMember })).error?.message).toContain("owner_only");
    expect((await manager.rpc("set_member_role", { p_member: managerMember, p_role: "owner" })).error?.message).toContain("not_yourself");
    expect((await owner.rpc("remove_member", { p_member: ownerMember })).error?.message).toContain("not_yourself");
    expect((await r.db.rpc("remove_member", { p_member: managerMember })).error).not.toBeNull();

    expect((await manager.rpc("remove_member", { p_member: member })).error).toBeNull();
    expect((await admin.from("business_members").select("status").eq("id", member).single()).data?.status).toBe("suspended");
    expect((await r.db.from("businesses").select("id").eq("id", biz)).data).toEqual([]);

    // Invited back, with a new role.
    const back = token();
    await owner.rpc("create_invitation", { p_business: biz, p_email: r.email, p_role: "manager", p_display_name: "", p_token_hash: back.hash });
    expect((await r.db.rpc("accept_invitation", { p_token_hash: back.hash })).error).toBeNull();
    expect((await admin.from("business_members").select("id, role, status").eq("business_id", biz).eq("user_id", r.id).single()).data).toEqual({ id: member, role: "manager", status: "active" });
  });

  it("keeps the internal rule check away from clients", async () => {
    expect((await owner.rpc("check_member_change" as never, {} as never)).error).not.toBeNull();
  });
});
