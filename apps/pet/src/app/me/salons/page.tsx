import { MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EmptyState } from "@lyra/ui";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { FavouriteButton } from "@/components/portal/FavouriteButton";
import { listings, myFavourites } from "@/features/portal/queries";
import { formatAud } from "@/features/services/pricing";
import { getSessionUser } from "@lyra/platform/auth/session";
import { GuestFavourite } from "@/components/guest/GuestSalonActions";
import { DistanceCredit, DistanceTag, NearbyBar } from "@/components/region/NearbyBar";
import { myPlace } from "@/features/region/cookie";
import { nearestFirst } from "@/features/region/distance";
import { kmFrom } from "@/features/region/near";

import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("salons");
const TINTS = ["bg-primary-tint", "bg-mint-tint", "bg-coral-tint", "bg-sky-tint", "bg-butter-tint"];

/** Grooming salons listed on Lyra Pet: nearest first once we know the pet owner's suburb (ADR 0016), else favourites first. Guests see the same list (ADR 0014). */
export default async function Salons() {
  const guest = !(await getSessionUser());
  const [all, favourites, t, place] = await Promise.all([listings(), guest ? new Set<string>() : myFavourites(), getTranslations("salons"), myPlace()]);
  const byFavourite = [...all].sort((a, b) => Number(favourites.has(b.slug)) - Number(favourites.has(a.slug))).map((s) => ({ ...s, km: kmFrom(place, s) }));
  const sorted = place ? nearestFirst(byFavourite) : byFavourite;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("title")} description={t("description")} />
      <NearbyBar place={place} />
      {sorted.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((s, i) => (
            <li key={s.slug}>
              <article className={`lift relative flex h-full flex-col gap-3 overflow-hidden rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] ${TINTS[i % TINTS.length]}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-xl leading-tight font-semibold text-ink">
                    <Link href={`/me/salons/${s.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:underline">
                      {s.name}
                    </Link>
                  </h2>
                  {guest ? <GuestFavourite slug={s.slug} name={s.name} /> : <FavouriteButton slug={s.slug} name={s.name} initial={favourites.has(s.slug)} />}
                </div>
                {s.headline ? <p className="text-sm text-ink/80">{s.headline}</p> : null}
                <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink">
                  {s.suburb ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-4" aria-hidden /> {[s.suburb, s.state].filter(Boolean).join(", ")}
                    </span>
                  ) : null}
                  <DistanceTag km={s.km} />
                  <span>{t("services", { count: s.services })}{s.fromCents !== null ? ` · ${t("from", { price: formatAud(s.fromCents) })}` : ""}</span>
                  {!s.accepting || !s.services ? <span className="text-muted">{t("notTaking")}</span> : null}
                </p>
                <Mascot name={s.mascot} pose="peek" mood="happy" className="absolute -right-3 -bottom-4 w-20 opacity-90" />
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState art={<Mascot name="luna" mood="curious" className="w-28" />} title={t("emptyTitle")} description={t("emptyBody")} />
      )}
      {place && sorted.length ? <DistanceCredit /> : null}
    </div>
  );
}
