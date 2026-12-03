import type { Metadata } from "next";
import { Card, CardDescription, CardTitle } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { ROLES, can, canAssignRole, isRole } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { InviteForm } from "@/components/team/InviteForm";
import { TeamList } from "@/components/team/TeamList";
import { nowMs } from "@/features/scheduling/time";
import { activeMembers, pendingInvitations } from "@/features/team/invitations";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/features/team/schemas";

export const metadata: Metadata = { title: "Team" };

/** Invite people, change roles and remove people (ADR 0012). Owners and managers. */
export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role, userId } = await requireBusiness(slug);
  const back = { href: `/b/${slug}/settings`, label: "Settings" };
  if (!can(role, "team.manage")) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader title="Team" back={back} />
        <Card><p className="text-ink">Only owners and managers can manage the team.</p></Card>
      </div>
    );
  }
  const now = nowMs();
  const [members, invites] = await Promise.all([activeMembers(business.id), pendingInvitations(business.id, now)]);
  const assignable = ROLES.filter((r) => canAssignRole(role, r));
  const expires = (iso: string) => new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", timeZone: business.timezone }).format(new Date(iso));
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Team" description="Everyone who can sign in to your business, and what they can do." back={back} />

      <Card className="flex flex-col gap-4" aria-labelledby="invite-title">
        <div>
          <CardTitle id="invite-title">Invite someone</CardTitle>
          <CardDescription>They&apos;ll get an email with a link to join. They sign in, or create a free account, with that email address.</CardDescription>
        </div>
        <InviteForm slug={slug} roles={assignable} />
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="team-title">
        <CardTitle id="team-title">Your team</CardTitle>
        <TeamList
          slug={slug}
          assignable={assignable}
          members={members.flatMap((m) => (isRole(m.role) ? [{ id: m.id, name: m.name, role: m.role, you: m.userId === userId, editable: m.userId !== userId && (m.role !== "owner" || role === "owner") }] : []))}
          invites={invites.flatMap((i) => (isRole(i.role) ? [{ id: i.id, email: i.email, role: i.role, displayName: i.displayName, expiresLabel: expires(i.expiresAt), expired: i.expired, editable: i.role !== "owner" || role === "owner" }] : []))}
        />
        <p className="text-xs text-muted">Removing someone takes away their access straight away. Their past appointments keep their name, and you can invite them back later.</p>
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="roles-title">
        <CardTitle id="roles-title">What each role can do</CardTitle>
        <dl className="flex flex-col gap-2 text-sm">
          {ROLES.map((r) => (
            <div key={r}>
              <dt className="font-semibold text-ink">{ROLE_LABELS[r]}</dt>
              <dd className="text-muted">{ROLE_DESCRIPTIONS[r]}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
