import { MapPin, Navigation, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { isFar, roundKm } from "@/features/region/distance";
import type { Place } from "@/features/region/places";
import { PlacePicker } from "./PlacePicker";

/**
 * Where the pet owner is, above salon lists (ADR 0016): a prompt to choose a
 * suburb when we don't know it, otherwise "Near Richmond VIC 3121" with a way
 * to change it. Works without JavaScript apart from the suburb search.
 */
export function NearbyBar({ place }: { place: Place | null }) {
  const t = useTranslations("near");
  if (!place)
    return (
      <section aria-labelledby="where-title" className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-sky-tint p-5 shadow-[var(--shadow-card)]">
        <h2 id="where-title" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <MapPin className="size-5" aria-hidden /> {t("whereTitle")}
        </h2>
        <p className="text-sm text-ink/80">{t("whereBody")}</p>
        <PlacePicker />
      </section>
    );
  return (
    <details className="group rounded-[var(--radius-card)] bg-surface px-4 py-2 shadow-[var(--shadow-card)]">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <MapPin className="size-4" aria-hidden /> {t("near", { place: `${place.suburb} ${place.state} ${place.postcode}` })}
        </span>
        <span className="font-semibold text-primary-text underline group-open:hidden">{t("change")}</span>
      </summary>
      <div className="pt-2 pb-3">
        <PlacePicker />
      </div>
    </details>
  );
}

/** "About 8 km away", or a clear warning when a salon is far (more than FAR_KM) (ADR 0016). */
export function DistanceTag({ km }: { km: number | null }) {
  const t = useTranslations("near");
  if (km === null) return null;
  const rounded = roundKm(km);
  return isFar(km) ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold text-white">
      <TriangleAlert className="size-3.5" aria-hidden />
      <span>{t("far", { km: rounded })}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
      <Navigation className="size-4" aria-hidden />
      <span>{t("away", { km: rounded })}</span>
    </span>
  );
}

/** Credit for the postcode data (GeoNames, CC BY 4.0), shown wherever distances are. */
export function DistanceCredit() {
  const t = useTranslations("near");
  return <p className="text-xs text-muted">{t("credit")}</p>;
}

/** A warning panel for a far salon (ADR 0016): on the salon's page and before booking. */
export function FarWarning({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <section role="note" aria-label={title} className="flex items-start gap-3 rounded-[var(--radius-card)] border-2 border-danger bg-danger-tint p-4 sm:p-5">
      <TriangleAlert className="mt-0.5 size-6 shrink-0 text-danger" aria-hidden />
      <div className="flex flex-col gap-2">
        <p className="font-display text-lg font-semibold text-ink">{title}</p>
        <p className="text-sm text-ink">{body}</p>
        {children}
      </div>
    </section>
  );
}
