import type { Metadata } from "next";
import { CheckCircle2, Circle } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Card, CardDescription, CardTitle } from "@lyra/ui";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { Board, type TileView } from "@/components/dashboard/Board";
import { Greeting } from "@/components/dashboard/Greeting";
import { CloseAppointments } from "@/components/scheduling/CloseAppointments";
import { AchievementsTile, CustomersTile, GroomersTile, LoyaltyTile, RequestsTile, RevenueTile, ReviewsTile, ServicesTile, TodayTile } from "@/components/dashboard/TileContents";
import { allowedTiles, type TileId } from "@/features/dashboard/layout";
import { getDashboard } from "@/features/dashboard/queries";

import { DATE_TIME } from "@/i18n/dates";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.titles"))("dashboard") };
}

/**
 * Business dashboard (ADR 0003): a greeting from today's mascot, then a
 * personal board of tiles counted from real records. Set-up steps stay
 * until the business is ready to take bookings.
 */
export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await requireBusiness(slug);
  const { business, role } = ctx;
  const db = await createSupabaseServerClient();
  const [d, { count: locations }, { count: hoursSet }, { data: policy }] = await Promise.all([
    getDashboard(ctx),
    db.from("locations").select("id", { count: "exact", head: true }).eq("business_id", business.id).is("archived_at", null),
    db.from("staff_hours").select("id", { count: "exact", head: true }).eq("business_id", business.id),
    db.from("booking_policies").select("online_enabled").eq("business_id", business.id).maybeSingle(),
  ]);
  const tz = business.timezone;
  const [t, format] = await Promise.all([getTranslations("staff.dashboard"), getFormatter()]);
  const when = (iso: string) => format.dateTime(new Date(iso), { ...DATE_TIME, timeZone: tz });
  const toClose = d.toClose.map((a) => ({ id: a.id, status: a.status, title: `${a.petName} · ${a.customerName}`, when: `${when(a.startsAt)} · ${d.teamNames[a.groomerId] ?? t("teamMember")}` }));
  const oldest = d.toClose[0] ? new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(d.toClose[0].startsAt)) : null;
  const all: Record<TileId, TileView> = {
    today: { title: t("tiles.today"), href: `/b/${slug}/calendar`, action: t("actions.openCalendar"), tint: "bg-primary-tint", node: <TodayTile d={d} slug={slug} tz={tz} /> },
    requests: { title: t("tiles.requests"), href: `/b/${slug}/requests`, action: d.pendingRequests.length ? t("actions.reviewRequests") : t("actions.openRequests"), tint: "bg-coral-tint", node: <RequestsTile d={d} slug={slug} tz={tz} /> },
    // Groomers have no Settings in their menu, so their tile opens the shift board instead of team hours.
    groomers: { title: t("tiles.groomers"), href: role === "groomer" ? `/b/${slug}/shifts` : `/b/${slug}/settings/hours`, action: role === "groomer" ? t("actions.shiftBoard") : t("actions.teamHours"), tint: "bg-sky-tint", node: <GroomersTile d={d} /> },
    customers: { title: t("tiles.customers"), href: `/b/${slug}/customers`, action: t("actions.openCustomers"), tint: "bg-mint-tint", node: <CustomersTile d={d} /> },
    services: { title: t("tiles.services"), href: `/b/${slug}/services`, action: t("actions.servicesPrices"), tint: "bg-butter-tint", node: <ServicesTile d={d} /> },
    revenue: { title: t("tiles.revenue"), href: `/b/${slug}/grooming`, action: t("actions.groomingRecords"), tint: "bg-lavender-tint", node: <RevenueTile d={d} /> },
    reviews: { title: t("tiles.reviews"), href: `/b/${slug}/reviews`, action: t("actions.readReviews"), tint: "bg-coral-tint", node: <ReviewsTile d={d} /> },
    loyalty: { title: t("tiles.loyalty"), href: `/b/${slug}/settings/loyalty`, action: t("actions.rewardsSettings"), tint: "bg-mint-tint", node: <LoyaltyTile d={d} /> },
    achievements: { title: t("tiles.achievements"), href: `/b/${slug}/grooming`, action: t("actions.seeGrooms"), tint: "bg-surface", node: <AchievementsTile d={d} /> },
  };
  const tiles = Object.fromEntries(allowedTiles(role).map((t) => [t, all[t]]));
  const directoryCount = d.customers.total;
  const services = d.services.active;
  const steps = [
    { done: !!business.abn, label: t("setup.abn"), href: `/b/${slug}/settings#details` },
    { done: (locations ?? 0) > 0, label: t("setup.locations"), href: `/b/${slug}/settings#locations` },
    { done: services > 0, label: t("setup.services"), href: `/b/${slug}/services` },
    { done: directoryCount > 0, label: t("setup.customer"), href: `/b/${slug}/customers/new` },
    { done: (hoursSet ?? 0) > 0, label: t("setup.hours"), href: `/b/${slug}/settings/hours` },
    { done: !!policy?.online_enabled, label: t("setup.online"), href: `/b/${slug}/settings/hours` },
  ];
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <Greeting businessName={business.name} tz={tz} visitsToday={d.today.length} toConfirm={d.awaitingConfirmation.length + d.pendingRequests.length} />
      {(role !== "owner" && role !== "manager") || steps.every((x) => x.done) ? null : (
      <Card aria-labelledby="setup-title">
        <CardTitle id="setup-title">{t("setup.title")}</CardTitle>
        <CardDescription>{t("setup.body")}</CardDescription>
        <ul className="mt-4 flex flex-col gap-1">
          {steps.map((s) => (
            <li key={s.label}>
              <Link href={s.href} className="flex items-center gap-3 rounded-[var(--radius-control)] p-2 text-sm hover:bg-surface-2">
                {s.done ? <CheckCircle2 className="size-5 text-success" aria-label={t("setup.done")} /> : <Circle className="size-5 text-muted" aria-label={t("setup.notDone")} />}
                <span className={s.done ? "text-muted line-through" : undefined}>{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      )}
      {toClose.length ? <CloseAppointments slug={slug} items={toClose} calendarHref={`/b/${slug}/calendar${oldest ? `?date=${oldest}` : ""}`} /> : null}
      <Board slug={slug} initial={d.layout} tiles={tiles} />
    </div>
  );
}
