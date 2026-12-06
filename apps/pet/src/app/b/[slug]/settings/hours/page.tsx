import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Card, CardDescription, CardTitle } from "@lyra/ui";
import { serverEnv } from "@lyra/platform/env";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { ClosureForm, LocationHoursForm, PolicyForm, RemoveButton, StaffHoursForm, TimeOffForm } from "@/components/scheduling/HoursForms";
import { schedulingSetup } from "@/features/scheduling/queries";
import { localToday } from "@/features/scheduling/time";
import { listTeam } from "@/features/team/queries";
import { roleText } from "@/components/staff-text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("hours"))("title") };
}

/** /b/[slug]/settings/hours — opening hours, team hours, time off, closures and online booking (owners and managers edit). */
export default async function HoursPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [setup, team] = await Promise.all([schedulingSetup(business.id), listTeam(business.id)]);
  const tz = business.timezone;
  const today = localToday(tz);
  const locations = setup.locations.filter((l) => !l.isMobile);
  const editable = can(role, "hours.manage");
  const bookingUrl = `${serverEnv().APP_URL}/book/${business.slug}`;
  const [t, staff, format] = await Promise.all([getTranslations("hours"), getTranslations("staff"), getFormatter()]);
  const fmt = (iso: string, zone: string) => format.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: zone });
  const member = (id: string) => team.find((m) => m.id === id)?.name ?? t("member");
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro")} back={{ href: `/b/${slug}/settings`, label: t("settings") }} />
      {!editable ? <p className="rounded-[var(--radius-control)] bg-surface-2 px-4 py-3 text-sm text-muted">{t("readOnly")}</p> : null}
      <fieldset disabled={!editable} className="contents">
        <Card aria-labelledby="online-title">
          <CardTitle id="online-title">{t("online")}</CardTitle>
          <CardDescription>{t("onlineBody")}</CardDescription>
          <div className="mt-4"><PolicyForm slug={slug} policy={setup.policy} bookingUrl={bookingUrl} /></div>
        </Card>
        {locations.map((l) => (
          <Card key={l.id} aria-labelledby={`loc-${l.id}`}>
            <CardTitle id={`loc-${l.id}`}>{t("openingAt", { location: l.name })}</CardTitle>
            <div className="mt-3"><LocationHoursForm slug={slug} locationId={l.id} hours={setup.locationHours.filter((h) => h.locationId === l.id)} /></div>
          </Card>
        ))}
        <Card aria-labelledby="team-title">
          <CardTitle id="team-title">{t("team")}</CardTitle>
          <CardDescription>{t("teamBody")}</CardDescription>
          <div className="mt-4 flex flex-col gap-6">
            {team.map((m) => (
              <section key={m.id} aria-labelledby={`staff-${m.id}`} className="flex flex-col gap-2">
                <h3 id={`staff-${m.id}`} className="font-medium">{m.name} <span className="text-sm font-normal text-muted">· {roleText(staff, m.role)}</span></h3>
                <StaffHoursForm slug={slug} memberId={m.id} name={m.name} locations={locations.map((x) => ({ id: x.id, name: x.name }))} hours={setup.staffHours.filter((h) => h.memberId === m.id)} />
              </section>
            ))}
          </div>
        </Card>
        <Card aria-labelledby="off-title">
          <CardTitle id="off-title">{t("timeOff")}</CardTitle>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {setup.timeOff.length ? setup.timeOff.map((off) => (
              <li key={off.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] bg-surface-2 px-3 py-1">
                <span>{member(off.memberId)}: {fmt(off.startsAt, tz)} – {fmt(off.endsAt, tz)}{off.reason ? ` · ${off.reason}` : ""}</span>
                {editable ? <RemoveButton slug={slug} kind="timeOff" id={off.id} label={t("removeTimeOff", { name: member(off.memberId) })} /> : null}
              </li>
            )) : <li className="text-muted">{t("noTimeOff")}</li>}
          </ul>
          <div className="mt-4"><TimeOffForm slug={slug} members={team.map((m) => ({ id: m.id, name: m.name }))} today={today} /></div>
        </Card>
        <Card aria-labelledby="closed-title">
          <CardTitle id="closed-title">{t("closures")}</CardTitle>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {setup.closures.length ? setup.closures.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] bg-surface-2 px-3 py-1">
                <span>{c.startsOn === c.endsOn ? c.startsOn : `${c.startsOn} – ${c.endsOn}`} · {c.locationId ? (locations.find((l) => l.id === c.locationId)?.name ?? t("location")) : t("wholeBusiness")}{c.reason ? ` · ${c.reason}` : ""}</span>
                {editable ? <RemoveButton slug={slug} kind="closure" id={c.id} label={t("removeClosure", { date: c.startsOn })} /> : null}
              </li>
            )) : <li className="text-muted">{t("noClosures")}</li>}
          </ul>
          <div className="mt-4"><ClosureForm slug={slug} locations={locations.map((l) => ({ id: l.id, name: l.name }))} today={today} /></div>
        </Card>
      </fieldset>
    </div>
  );
}
