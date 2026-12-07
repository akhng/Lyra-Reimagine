"use client";
import { LocateFixed, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition } from "react";
import { Button, Input } from "@lyra/ui";
import { locateMeAction, searchPlacesAction, setPlaceAction, type PlaceOption } from "@/features/region/actions";

/**
 * Choose your suburb (ADR 0016): type a suburb or postcode and pick from the
 * matches, or use the phone's location (turned into a suburb on the server;
 * the reading itself is not kept).
 */
export function PlacePicker() {
  const t = useTranslations("near");
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<PlaceOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const onType = (q: string) => {
    setQuery(q);
    setError(null);
    clearTimeout(timer.current);
    if (q.trim().length < 2) return setOptions(null);
    // A short pause so each keystroke doesn't ask the server.
    timer.current = setTimeout(async () => setOptions(await searchPlacesAction(q)), 200);
  };
  const choose = (o: PlaceOption) =>
    start(async () => {
      const r = await setPlaceAction(o.postcode, o.suburb);
      if (r.ok) router.refresh();
    });
  const locate = () => {
    setError(null);
    if (!("geolocation" in navigator)) return setError(t("locateFailed"));
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        start(async () => {
          const r = await locateMeAction(pos.coords.latitude, pos.coords.longitude);
          setLocating(false);
          if (r.ok) router.refresh();
          else setError(t("locateFailed"));
        }),
      () => {
        setLocating(false);
        setError(t("locateFailed"));
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-q`} className="flex flex-1 flex-col gap-1.5 text-sm font-semibold text-ink">
          {t("label")}
          <Input id={`${id}-q`} value={query} onChange={(e) => onType(e.target.value)} placeholder={t("placeholder")} autoComplete="postal-code" inputMode="search" aria-describedby={`${id}-status`} disabled={pending} />
        </label>
        <Button type="button" variant="secondary" onClick={locate} disabled={pending || locating}>
          <LocateFixed className="size-4" aria-hidden /> {locating ? t("locating") : t("useLocation")}
        </Button>
      </div>
      <p id={`${id}-status`} aria-live="polite" className={error ? "text-sm font-semibold text-danger" : "sr-only"}>
        {error ?? (options ? t("suggestions", { count: options.length }) : "")}
      </p>
      {options && !options.length ? <p className="text-sm text-muted">{t("noMatches")}</p> : null}
      {options?.length ? (
        <ul aria-label={t("suggestionsLabel")} className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
          {options.map((o) => (
            <li key={`${o.suburb}-${o.postcode}`}>
              <button type="button" onClick={() => choose(o)} disabled={pending} className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-sm text-ink hover:bg-surface-2 focus-visible:bg-surface-2 disabled:opacity-60">
                <MapPin className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="font-semibold">{o.suburb}</span>
                <span className="text-muted">
                  {o.state} {o.postcode}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
