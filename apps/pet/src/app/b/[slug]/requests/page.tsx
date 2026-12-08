import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Badge, buttonVariants, EmptyState } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { PetAvatar } from "@/components/PetAvatar";
import { CloseRequest } from "@/components/requests/CloseRequest";
import { ReviewControls } from "@/components/requests/ReviewControls";
import { allocationSettings } from "@/features/shifts/queries";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { breedText } from "@/components/portal/pet-text";
import { marketplaceProfile, requestsForBusiness } from "@/features/requests/queries";
import { minutesToHhmm, toLocal } from "@/features/scheduling/time";
import { formatAud } from "@/features/services/pricing";
import { listTeam } from "@/features/team/queries";
import { requestPayments, takesCardPayments } from "@/features/payments/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("req"))("title") };
}

/** Booking requests from pet owners, as visual cards; the front desk confirms a groomer and time or declines. */
export default async function Requests({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const tz = business.timezone;
  const [everything, team, listing, allocation, cards] = await Promise.all([requestsForBusiness(business.id), listTeam(business.id), marketplaceProfile(business.id), allocationSettings(business.id), takesCardPayments(business.id)]);
  // Unpaid drafts aren't the salon's business until the customer pays.
  const all = everything.filter((r) => r.status !== "draft");
  const paid = await requestPayments(all.map((r) => r.id));
  const nameOf = (id: string | null) => team.find((m) => m.id === id)?.name ?? null;
  const waiting = all.filter((r) => ["awaiting_review", "open", "submitted"].includes(r.status));
  const recent = all.filter((r) => !waiting.includes(r)).slice(0, 20);
  const canReview = can(role, "appointments.manage");
  const groomers = team.filter((m) => m.role !== "receptionist").map((m) => ({ id: m.id, name: m.name }));
  const [t, pets, portal, format] = await Promise.all([getTranslations("req"), getTranslations("pets"), getTranslations("portal"), getFormatter()]);
  const fmt = (iso: string) => format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: tz });
  const dayFmt = (d: string) => format.dateTime(new Date(`${d}T00:00:00Z`), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const mode = (["manual", "open", "automatic", "assigned_only"] as const).find((m) => m === allocation.mode);
  const sizeText = (s: string | null) => (s === "toy" || s === "small" || s === "medium" || s === "large" || s === "giant" ? pets(`size.${s}`) : s);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={t("heading")} description={t("intro", { mode: mode ? t(`modeShort.${mode}`) : allocation.mode })} actions={can(role, "business.edit") ? <Link href={`/b/${slug}/settings/listing`} className={buttonVariants({ variant: "secondary" })}>{t("listingSettings")}</Link> : null} />
      {!listing?.listed ? (
        <p className="rounded-[var(--radius-card)] bg-butter-tint p-4 text-sm font-semibold text-ink">{t("notListed")} {can(role, "business.edit") ? <Link href={`/b/${slug}/settings/listing`} className="underline">{t("turnOn")}</Link> : t("askOwner")}</p>
      ) : !cards ? (
        <p className="rounded-[var(--radius-card)] bg-butter-tint p-4 text-sm font-semibold text-ink">{t("needsStripe")} {role === "owner" ? <Link href={`/b/${slug}/payments`} className="underline">{t("connectStripe")}</Link> : t("askOwnerStripe")}</p>
      ) : null}
      <section aria-labelledby="waiting" className="flex flex-col gap-3">
        <h2 id="waiting" className="font-display text-2xl font-semibold text-ink">{t("waiting")} {waiting.length ? <span className="text-muted">({waiting.length})</span> : null}</h2>
        {waiting.length ? (
          <ul className="grid gap-4 lg:grid-cols-2">
            {waiting.map((r) => {
              const pref = r.preferredStart ? toLocal(Date.parse(r.preferredStart), tz) : null;
              return (
                <li key={r.id}>
                  <article className="lift flex h-full flex-col gap-3 rounded-[var(--radius-card)] bg-coral-tint p-5 shadow-[var(--shadow-card)]">
                    <div className="flex items-center gap-4">
                      <PetAvatar url={r.pet.photoUrl} species={r.pet.species} name={r.pet.name} size="lg" alt={r.pet.photoUrl ? pets("photoOf", { name: r.pet.name }) : ""} />
                      <div className="min-w-0">
                        <h3 className="font-display text-2xl leading-tight font-bold text-ink">{r.pet.name}</h3>
                        <p className="text-sm font-semibold text-ink/80">{[breedText(pets, r.pet.breed, r.pet.species), sizeText(r.pet.size)].filter(Boolean).join(" · ")}</p>
                        <p className="text-xs text-muted">{t("owner", { name: r.customerName })}</p>
                        {paid.get(r.id)?.status === "paid" ? <Badge tone="success" className="mt-1">{t("paid", { amount: formatAud(paid.get(r.id)?.amount ?? 0) })}</Badge> : null}
                      </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div className="col-span-2 rounded-2xl bg-surface/80 px-3 py-2"><dt className="text-xs text-muted">{t("services")}</dt><dd className="font-semibold text-ink">{format.list(r.services)}</dd></div>
                      <div className="rounded-2xl bg-surface/80 px-3 py-2"><dt className="text-xs text-muted">{t("askedFor")}</dt><dd className="font-semibold text-ink">{r.preferredStart ? fmt(r.preferredStart) : format.list(r.windows.map((w) => t("dayPart", { day: dayFmt(w.date), part: portal(`part.${w.part}`) })))}</dd></div>
                      <div className="rounded-2xl bg-surface/80 px-3 py-2"><dt className="text-xs text-muted">{t("durationEstimate")}</dt><dd className="font-semibold text-ink tabular">{t("minutes", { count: r.minutes })} · {r.estimateCents !== null ? (r.estimateFrom ? t("from", { price: formatAud(r.estimateCents) }) : formatAud(r.estimateCents)) : "—"}</dd></div>
                    </dl>
                    {r.notes ? <p className="rounded-2xl bg-surface/80 px-3 py-2 text-sm text-ink"><span className="text-xs text-muted">{t("customerNotes")}</span>{r.notes}</p> : null}
                    {r.pet.ownerNotes ? <p className="rounded-2xl bg-surface/80 px-3 py-2 text-sm whitespace-pre-line text-ink"><span className="text-xs text-muted">{t("profileNotes")}</span>{r.pet.ownerNotes}</p> : null}
                    {r.status === "open" ? (
                      <div className="flex flex-col gap-2 border-t border-ink/10 pt-3">
                        <p className="text-sm font-semibold text-ink">
                          {r.assignedGroomerId ? t("onBoardFor", { name: nameOf(r.assignedGroomerId) ?? t("oneGroomer") }) : t("onBoardAny")}
                          {r.acceptDeadline ? t("until", { when: fmt(r.acceptDeadline) }) : ""}
                        </p>
                        {canReview ? <CloseRequest slug={slug} requestId={r.id} /> : null}
                      </div>
                    ) : canReview ? (
                      <ReviewControls acceptHours={allocation.acceptHours} slug={slug} requestId={r.id} team={groomers} defaultDate={pref?.date ?? r.windows[0]?.date ?? ""} defaultTime={pref ? minutesToHhmm(pref.minutes) : r.windows[0]?.part === "afternoon" ? "13:00" : "09:00"} />
                    ) : (
                      <p className="text-sm text-muted">{t("frontDesk")}</p>
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState art={<Mascot name="luna" mood="happy" className="w-28" />} title={t("emptyTitle")} description={t("emptyBody")} />
        )}
      </section>
      {recent.length ? (
        <section aria-labelledby="recent" className="flex flex-col gap-2">
          <h2 id="recent" className="font-display text-xl font-semibold text-ink">{t("recent")}</h2>
          <ul className="flex flex-col gap-1.5">
            {recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 text-sm shadow-[var(--shadow-card)]">
                <span className="font-semibold text-ink">{r.pet.name}</span>
                <span className="text-muted">{format.list(r.services)}</span>
                <StatusBadge status={r.status} />
                {r.acceptedBy ? <span className="text-muted">{t("acceptedBy", { name: nameOf(r.acceptedBy) ?? "" })}</span> : null}
                {r.appointmentId ? <Link href={`/b/${slug}/appointments/${r.appointmentId}`} className="ml-auto font-semibold text-primary-text hover:underline">{t("openAppt")}</Link> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
