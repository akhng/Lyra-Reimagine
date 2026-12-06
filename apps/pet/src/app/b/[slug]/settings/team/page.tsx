import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Card, CardDescription, CardTitle } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { ROLES, can, canAssignRole, isRole } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { InviteForm } from "@/components/team/InviteForm";
import { TeamList } from "@/components/team/TeamList";
import { nowMs } from "@/features/scheduling/time";
import { activeMembers, pendingInvitations } from "@/features/team/invitations";
import { roleText } from "@/components/staff-text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("team"))("title") };
}

/** Invite people, change roles and remove people (ADR 0012). Owners and managers. */
export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role, userId } = await requireBusiness(slug);
  const [t, staff, format] = await Promise.all([getTranslations("team"), getTranslations("staff"), getFormatter()]);
  const back = { href: `/b/${slug}/settings`, label: t("settings") };
  if (!can(role, "team.manage")) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader title={t("title")} back={back} />
        <Card><p className="text-ink">{t("onlyManagers")}</p></Card>
      </div>
    );
  }
  const now = nowMs();
  const [members, invites] = await Promise.all([activeMembers(business.id), pendingInvitations(business.id, now)]);
  const assignable = ROLES.filter((r) => canAssignRole(role, r));
  const expires = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "short", timeZone: business.timezone });
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro")} back={back} />

      <Card className="flex flex-col gap-4" aria-labelledby="invite-title">
        <div>
          <CardTitle id="invite-title">{t("invite")}</CardTitle>
          <CardDescription>{t("inviteHint")}</CardDescription>
        </div>
        <InviteForm slug={slug} roles={assignable} />
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="team-title">
        <CardTitle id="team-title">{t("yours")}</CardTitle>
        <TeamList
          slug={slug}
          assignable={assignable}
          members={members.flatMap((m) => (isRole(m.role) ? [{ id: m.id, name: m.name, role: m.role, you: m.userId === userId, editable: m.userId !== userId && (m.role !== "owner" || role === "owner") }] : []))}
          invites={invites.flatMap((i) => (isRole(i.role) ? [{ id: i.id, email: i.email, role: i.role, displayName: i.displayName, expiresLabel: expires(i.expiresAt), expired: i.expired, editable: i.role !== "owner" || role === "owner" }] : []))}
        />
        <p className="text-xs text-muted">{t("removeNote")}</p>
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="roles-title">
        <CardTitle id="roles-title">{t("rolesTitle")}</CardTitle>
        <dl className="flex flex-col gap-2 text-sm">
          {ROLES.map((r) => (
            <div key={r}>
              <dt className="font-semibold text-ink">{roleText(staff, r)}</dt>
              <dd className="text-muted">{staff(`roleInfo.${r}`)}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
