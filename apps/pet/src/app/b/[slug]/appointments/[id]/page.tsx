import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Globe, Repeat, Scissors } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardTitle, buttonVariants } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { NotesForm, RescheduleForm, StatusButtons } from "@/components/scheduling/AppointmentControls";
import { STATUS_TONE } from "@/components/scheduling/status";
import { needsClosing } from "@/features/scheduling/closing";
import { getAppointment, schedulingSetup } from "@/features/scheduling/queries";
import { GROOMER_STATUSES, STATUSES } from "@/features/scheduling/schemas";
import { apptStatusText } from "@/components/staff-text";
import { minutesToHhmm, nowMs, toLocal } from "@/features/scheduling/time";
import { formatAud } from "@/features/services/pricing";
import { listTeam } from "@/features/team/queries";
import { param, uuidOr404 } from "@/lib/params";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("sched"))("appt.title") };
}

export default async function AppointmentPage({ params, searchParams }: { params: Promise<{ slug: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug, id: raw } = await params;
  const sp = await searchParams;
  const id = uuidOr404(raw);
  const { business, role, userId } = await requireBusiness(slug);
  const [a, team, setup] = await Promise.all([getAppointment(business.id, id), listTeam(business.id), schedulingSetup(business.id)]);
  if (!a) notFound();
  const zone = setup.locations.find((l) => l.id === a.locationId)?.timezone ?? business.timezone;
  const s = toLocal(Date.parse(a.startsAt), zone);
  const e = toLocal(Date.parse(a.serviceEndsAt), zone);
  const [t, staff, format] = await Promise.all([getTranslations("sched"), getTranslations("staff"), getFormatter()]);
  const day = format.dateTime(new Date(a.startsAt), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone });
  const groomer = team.find((m) => m.id === a.groomerId);
  const frontDesk = can(role, "appointments.manage");
  const isOwnGroomer = groomer?.userId === userId;
  const allowed = frontDesk ? [...STATUSES] : isOwnGroomer ? [...GROOMER_STATUSES] : [];
  const live = !["cancelled", "completed", "no_show"].includes(a.status);
  const ended = needsClosing(a, nowMs());
  const skipped = param(sp.skipped).split(",").filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <PageHeader
        back={{ href: `/b/${slug}/calendar?date=${s.date}`, label: t("calendar") }}
        title={`${a.petName} · ${a.customerName}`}
        description={t("appt.when", { day, start: minutesToHhmm(s.minutes), end: minutesToHhmm(e.minutes), groomer: groomer?.name ?? t("appt.aTeamMember") })}
        actions={<Badge tone={STATUS_TONE[a.status]}>{apptStatusText(staff, a.status)}</Badge>}
      />
      {skipped.length ? <p role="status" className="rounded-[var(--radius-control)] bg-warning-tint px-4 py-3 text-sm text-warning">{t("appt.skipped", { dates: format.list(skipped.map((d) => format.dateTime(new Date(`${d}T00:00:00Z`), { day: "numeric", month: "short", timeZone: "UTC" }))) })}</p> : null}
      {ended && allowed.length ? (
        <p role="status" className="rounded-[var(--radius-control)] border border-warning/50 bg-warning-tint px-4 py-3 text-sm text-text">
          {t.rich(a.status === "booked" || a.status === "confirmed" ? "appt.finishedNoShow" : "appt.finished", { pet: a.petName, strong: (c) => <strong>{c}</strong> })}
        </p>
      ) : null}
      {a.status === "cancelled" && a.cancellationReason ? <p className="rounded-[var(--radius-control)] bg-danger-tint px-4 py-3 text-sm text-danger">{t("appt.cancelled", { reason: a.cancellationReason })}</p> : null}
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-5">
          {allowed.length && live ? (
            <Card aria-labelledby="next-title">
              <CardTitle id="next-title">{ended ? t("appt.closeTitle") : t("appt.nextStep")}</CardTitle>
              <div className="mt-3"><StatusButtons slug={slug} id={a.id} status={a.status} allowed={allowed} ended={ended} /></div>
            </Card>
          ) : null}
          {a.status === "completed" || a.status === "in_progress" ? (
            <Card aria-labelledby="groom-title">
              <CardTitle id="groom-title">{t("appt.groomingRecord")}</CardTitle>
              {a.groomingRecordId ? (
                <p className="mt-2 text-sm">{t("appt.recorded")} <Link href={`/b/${slug}/pets/${a.petId}`} className="text-primary-text underline">{t("appt.seeHistory", { pet: a.petName })}</Link></p>
              ) : (
                <Link href={`/b/${slug}/pets/${a.petId}/groom?appointment=${a.id}`} className={`${buttonVariants()} mt-3`}><Scissors className="size-4" aria-hidden /> {t("appt.recordGroom")}</Link>
              )}
            </Card>
          ) : null}
          {frontDesk && live ? (
            <Card aria-labelledby="move-title">
              <CardTitle id="move-title">{t("appt.reschedule")}</CardTitle>
              <div className="mt-3"><RescheduleForm slug={slug} id={a.id} date={s.date} time={minutesToHhmm(s.minutes)} groomerId={a.groomerId} groomers={team.map((m) => ({ id: m.id, name: m.name }))} /></div>
            </Card>
          ) : null}
          {frontDesk ? (
            <Card aria-labelledby="notes-title">
              <CardTitle id="notes-title" className="sr-only">{t("appt.notes")}</CardTitle>
              <NotesForm slug={slug} id={a.id} notes={a.notes} />
            </Card>
          ) : a.notes ? <Card><CardTitle>{t("appt.notes")}</CardTitle><p className="mt-2 whitespace-pre-line text-sm">{a.notes}</p></Card> : null}
        </div>
        <Card aria-labelledby="details-title">
          <CardTitle id="details-title">{t("appt.details")}</CardTitle>
          <dl className="mt-3 flex flex-col gap-3 text-sm">
            <div><dt className="text-muted">{t("appt.pet")}</dt><dd><Link href={`/b/${slug}/pets/${a.petId}`} className="text-primary-text underline-offset-4 hover:underline">{a.petName}</Link></dd></div>
            <div><dt className="text-muted">{t("appt.customer")}</dt><dd><Link href={`/b/${slug}/customers/${a.customerId}`} className="text-primary-text underline-offset-4 hover:underline">{a.customerName}</Link></dd></div>
            <div><dt className="text-muted">{t("appt.services")}</dt><dd>{a.services.join(", ") || "—"}</dd></div>
            <div><dt className="text-muted">{t("appt.estimate")}</dt><dd className="tabular">{a.priceCents !== null ? (a.priceFrom ? t("appt.from", { price: formatAud(a.priceCents) }) : formatAud(a.priceCents)) : "—"}</dd></div>
            {a.source === "online" ? <div className="flex items-center gap-1.5 text-muted"><Globe className="size-4" aria-hidden /> {t("appt.bookedOnline")}</div> : null}
            {a.seriesId ? <div className="flex items-center gap-1.5 text-muted"><Repeat className="size-4" aria-hidden /> {t("appt.repeating")}</div> : null}
            {a.customerNotes ? <div><dt className="text-muted">{t("appt.customerNote")}</dt><dd className="whitespace-pre-line">{a.customerNotes}</dd></div> : null}
          </dl>
        </Card>
      </div>
    </div>
  );
}
