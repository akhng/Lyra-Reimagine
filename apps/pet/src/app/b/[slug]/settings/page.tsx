import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Badge, Card, CardDescription, CardTitle, buttonVariants } from "@lyra/ui";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { BusinessDetailsForm, LocationForm } from "@/components/SettingsForms";
import { roleText } from "@/components/staff-text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("bset"))("title") };
}

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const db = await createSupabaseServerClient();
  const [{ data: locations }, { data: team }] = await Promise.all([
    db.from("locations").select("id, name, address_line, suburb, state, postcode, is_mobile").eq("business_id", business.id).is("archived_at", null).order("created_at"),
    // Former members whose account was deleted (ADR 0009) stay for past appointments but aren't the team.
    db.from("business_members").select("id, display_name, role, status").eq("business_id", business.id).eq("status", "active").not("user_id", "is", null).order("created_at"),
  ]);
  const { data: details } = await db.from("businesses").select("phone, email").eq("id", business.id).single();
  const canLocations = can(role, "locations.manage");
  const [t, staff] = await Promise.all([getTranslations("bset"), getTranslations("staff")]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink">{t("title")}</h1>

      <Card id="details" aria-labelledby="details-title">
        <CardTitle id="details-title">{t("details")}</CardTitle>
        <CardDescription>{t("detailsHint")}</CardDescription>
        <div className="mt-5">
          <BusinessDetailsForm slug={slug} canEdit={can(role, "business.edit")} business={{ name: business.name, timezone: business.timezone, abn: business.abn, gstRegistered: business.gstRegistered, phone: details?.phone ?? null, email: details?.email ?? null }} />
        </div>
      </Card>

      <Card aria-labelledby="hours-title">
        <CardTitle id="hours-title">{t("hours")}</CardTitle>
        <CardDescription>{t("hoursHint")}</CardDescription>
        <Link href={`/b/${slug}/settings/hours`} className={`${buttonVariants({ variant: "secondary" })} mt-4`}>{t("manageHours")}</Link>
      </Card>
      <Card aria-labelledby="listing-title">
        <CardTitle id="listing-title">{t("listing")}</CardTitle>
        <CardDescription>{t("listingHint")}</CardDescription>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/b/${slug}/settings/listing`} className={buttonVariants({ variant: "secondary" })}>{t("manageListing")}</Link>
          {can(role, "hours.manage") ? <Link href={`/b/${slug}/settings/allocation`} className={buttonVariants({ variant: "secondary" })}>{t("allocation")}</Link> : null}
          <Link href={`/b/${slug}/settings/loyalty`} className={buttonVariants({ variant: "secondary" })}>{t("loyalty")}</Link>
        </div>
      </Card>
      <Card id="locations" aria-labelledby="locations-title">
        <CardTitle id="locations-title">{t("locations")}</CardTitle>
        <CardDescription>{t("locationsHint")}</CardDescription>
        <ul className="mt-5 flex flex-col gap-6">
          {(locations ?? []).map((l, i) => (
            <li key={l.id} className="border-b border-border pb-6 last:border-0 last:pb-0">
              {canLocations ? (
                <LocationForm slug={slug} idPrefix={`loc${i}`} location={{ id: l.id, name: l.name, addressLine: l.address_line, suburb: l.suburb, state: l.state, postcode: l.postcode, isMobile: l.is_mobile }} />
              ) : (
                <p className="text-sm">
                  <span className="font-medium">{l.name}</span> {[l.suburb, l.state].filter(Boolean).join(", ")}
                </p>
              )}
            </li>
          ))}
        </ul>
        {canLocations ? (
          <details className="mt-6 rounded-[var(--radius-control)] border border-dashed border-border p-4">
            <summary className="cursor-pointer text-sm font-medium text-primary-text">{t("addLocation")}</summary>
            <div className="mt-4">
              <LocationForm slug={slug} idPrefix="new" />
            </div>
          </details>
        ) : null}
      </Card>

      <Card aria-labelledby="team-title">
        <CardTitle id="team-title">{t("team")}</CardTitle>
        <CardDescription>{t("teamHint")}</CardDescription>
        {can(role, "team.manage") ? <Link href={`/b/${slug}/settings/team`} className={`${buttonVariants({ variant: "secondary" })} mt-4`}>{t("manageTeam")}</Link> : null}
        <ul className="mt-4 divide-y divide-border">
          {(team ?? []).map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3 text-sm">
              <span className="font-medium">{m.display_name ?? t("teamMember")}</span>
              <span className="flex items-center gap-2">
                {m.status !== "active" ? <Badge tone="warning">{m.status}</Badge> : null}
                <Badge tone={m.role === "owner" ? "primary" : "neutral"}>
                  {roleText(staff, m.role)}
                </Badge>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {can(role, "business.close") ? (
        <Card aria-labelledby="close-title">
          <CardTitle id="close-title">{t("close")}</CardTitle>
          <CardDescription>{t("closeHint")}</CardDescription>
          <Link href={`/b/${slug}/settings/close`} className={`${buttonVariants({ variant: "secondary" })} mt-4`}>{t("close")}</Link>
        </Card>
      ) : null}
    </div>
  );
}
