import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { AlertTriangle, CalendarClock, CalendarPlus, Pencil, Scissors } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardTitle, EmptyState, buttonVariants } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { GroomComparison, GroomHistory } from "@/components/grooming/GroomHistory";
import { PageHeader } from "@/components/PageHeader";
import { PetAvatar } from "@/components/PetAvatar";
import { PetPhotoUpload } from "@/components/pets/PetPhotoUpload";
import { petHistory } from "@/features/grooming/queries";
import { appointmentsForPet } from "@/features/scheduling/queries";
import { minutesToHhmm, toLocal } from "@/features/scheduling/time";
import { getPet } from "@/features/pets/queries";
import { petAge } from "@/features/portal/schemas";
import { ageText } from "@/components/portal/pet-text";
import { DAY } from "@/i18n/dates";
import { listTeam } from "@/features/team/queries";
import { daysBetween, localDate } from "@/lib/dates";
import { param, uuidOr404 } from "@/lib/params";
import { Mascot } from "@/components/mascots/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("spet"))("profileTitle") };
}

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function Facts({ items, empty }: { items: Array<[string, string | number | null]>; empty: string }) {
  const shown = items.filter(([, v]) => v !== null && v !== "");
  if (!shown.length) return <p className="mt-2 text-sm text-muted">{empty}</p>;
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {shown.map(([k, v]) => (
        <div key={k}>
          <dt className="text-muted">{k}</dt>
          <dd className="whitespace-pre-line">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function PetProfile({ params, searchParams }: { params: Promise<{ slug: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug, id: rawId } = await params;
  const sp = await searchParams;
  const id = uuidOr404(rawId);
  const { business } = await requireBusiness(slug);
  const [pet, records, team, upcoming] = await Promise.all([getPet(business.id, id), petHistory(business.id, id), listTeam(business.id), appointmentsForPet(business.id, id, new Date().toISOString())]);
  if (!pet) notFound();
  const today = localDate(business.timezone);
  const last = records[0];
  const due = last && pet.groom_interval_weeks ? addDays(last.groomed_on, pet.groom_interval_weeks * 7) : null;
  const dueIn = due ? daysBetween(today, due) : null;
  const [t, petsT, format] = await Promise.all([getTranslations("spet"), getTranslations("pets"), getFormatter()]);
  const day = (iso: string) => format.dateTime(new Date(`${iso}T00:00:00Z`), { ...DAY, timeZone: "UTC" });
  const f = (k: Parameters<typeof t>[0]) => t(k);
  const age = ageText(petsT, petAge(pet.date_of_birth, pet.estimated_age_years, new Date(`${today}T00:00:00Z`)));
  const size = pet.size === "toy" || pet.size === "small" || pet.size === "medium" || pet.size === "large" || pet.size === "giant" ? t(`sizeShort.${pet.size}`) : pet.size;
  const sex = pet.sex === "female" || pet.sex === "male" ? t(`sex.${pet.sex}`) : null;
  const careAlerts: Array<[string, string | null]> = [[f("facts.allergies"), pet.allergies], [f("facts.medical"), pet.medical_notes], [f("facts.precautions"), pet.handling_precautions], [f("facts.sensitivities"), pet.sensitivities]];
  const hasAlerts = careAlerts.some(([, v]) => v);
  const groomerName = (mid: string | null) => team.find((m) => m.id === mid)?.name ?? null;
  const saved = param(sp.saved) === "groom";
  const partial = param(sp.photos) === "partial";
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <PageHeader
        back={{ href: `/b/${slug}/customers/${pet.customers.id}`, label: `${pet.customers.first_name} ${pet.customers.last_name ?? ""}`.trim() }}
        title={<span className="flex items-center gap-4"><PetAvatar url={pet.photoUrl} species={pet.species} size="lg" alt={pet.photoUrl ? petsT("photoOf", { name: pet.name }) : ""} /> {pet.name}</span>}
        description={[pet.breed, size, age, sex].filter((s): s is string => !!s).join(" · ") || undefined}
        actions={
          <>
            <Link href={`/b/${slug}/appointments/new?customer=${pet.customers.id}&pet=${id}`} className={buttonVariants()}><CalendarPlus className="size-4" aria-hidden /> {t("book")}</Link>
            <Link href={`/b/${slug}/pets/${id}/groom`} className={buttonVariants({ variant: "secondary" })}><Scissors className="size-4" aria-hidden /> {t("recordGroom")}</Link>
            <Link href={`/b/${slug}/pets/${id}/edit`} className={buttonVariants({ variant: "secondary" })}><Pencil className="size-4" aria-hidden /> {t("edit")}</Link>
          </>
        }
      />
      {saved ? <p role="status" className="rounded-[var(--radius-control)] bg-success-tint px-4 py-3 text-sm text-success">{t("saved")}</p> : null}
      {partial ? <p role="alert" className="rounded-[var(--radius-control)] bg-warning-tint px-4 py-3 text-sm text-warning">{t("partial")}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <PetPhotoUpload slug={slug} businessId={business.id} petId={id} />
        {due ? (
          <Badge tone={dueIn !== null && dueIn <= 0 ? "warning" : "neutral"}>
            <CalendarClock className="size-3.5" aria-hidden /> {dueIn !== null && dueIn <= 0 ? t("dueSince", { date: day(due) }) : t("nextDue", { date: day(due) })}
          </Badge>
        ) : null}
      </div>
      {hasAlerts ? (
        <section aria-labelledby="care-title" className="rounded-[var(--radius-card)] border border-warning/40 bg-warning-tint p-5">
          <h2 id="care-title" className="flex items-center gap-2 font-display text-lg font-semibold text-warning"><AlertTriangle className="size-5" aria-hidden /> {t("care")}</h2>
          <Facts items={careAlerts} empty={t("nothing")} />
        </section>
      ) : null}
      {pet.owner_notes ? (
        <section aria-labelledby="owner-notes-title" className="rounded-[var(--radius-card)] bg-sky-tint p-5">
          <h2 id="owner-notes-title" className="font-display text-lg font-semibold text-ink">{t("ownerNotes")}</h2>
          <p className="mt-1 text-sm whitespace-pre-line text-ink">{pet.owner_notes}</p>
          <p className="mt-2 text-xs text-muted">{t("ownerNotesHint")}</p>
        </section>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card aria-labelledby="prefs-title">
          <CardTitle id="prefs-title">{t("prefs")}</CardTitle>
          <Facts empty={t("nothing")} items={[[f("facts.cut"), pet.preferred_cut], [f("facts.coatLength"), pet.coat_length], [f("facts.style"), pet.grooming_style], [f("facts.shampoo"), pet.shampoo], [f("facts.finishing"), pet.finishing_products], [f("facts.nails"), pet.nail_preferences], [f("facts.ears"), pet.ear_cleaning], [f("facts.noise"), pet.noise_sensitivity], [f("facts.behaviour"), pet.behaviour], [f("facts.handling"), pet.handling_preferences]]} />
        </Card>
        <Card aria-labelledby="about-title">
          <CardTitle id="about-title">{t("about")}</CardTitle>
          <Facts empty={t("nothing")} items={[[f("facts.coat"), [pet.coat_type, pet.coat_colour].filter(Boolean).join(", ") || null], [f("facts.weight"), pet.weight_kg ? t("kg", { count: pet.weight_kg }) : null], [f("facts.dob"), pet.date_of_birth ? day(pet.date_of_birth) : null], [f("facts.microchip"), pet.microchip], [f("facts.every"), pet.groom_interval_weeks ? t("weeks", { count: pet.groom_interval_weeks }) : null], [f("facts.skinCoat"), pet.skin_coat_concerns], [f("facts.emergency"), pet.emergency_contact]]} />
        </Card>
      </div>
      {upcoming.length ? (
        <section aria-labelledby="upcoming-title" className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 id="upcoming-title" className="font-display text-lg font-semibold text-ink">{t("upcoming")}</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {upcoming.map((a) => {
              const st = toLocal(Date.parse(a.startsAt), business.timezone);
              return <li key={a.id}><Link href={`/b/${slug}/appointments/${a.id}`} className="text-primary-text underline-offset-4 hover:underline">{t("dayAt", { date: day(st.date), time: minutesToHhmm(st.minutes) })}</Link> · {format.list(a.services)}</li>;
            })}
          </ul>
        </section>
      ) : null}
      <GroomComparison petName={pet.name} records={records} />
      <section aria-labelledby="history-title" className="flex flex-col gap-3">
        <h2 id="history-title" className="font-display text-xl font-semibold text-ink">{t("history")}</h2>
        {records.length === 0 ? (
          <EmptyState art={<Mascot name="mochi" mood="curious" className="w-28" />} icon={<Scissors />} title={t("noGroomsTitle")} description={t("noGroomsBody")} action={<Link href={`/b/${slug}/pets/${id}/groom`} className={buttonVariants()}>{t("recordGroom")}</Link>} />
        ) : (
          <GroomHistory petName={pet.name} records={records} groomerName={groomerName} />
        )}
      </section>
    </div>
  );
}
