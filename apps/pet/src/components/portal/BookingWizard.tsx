"use client";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, cn, FormField, Input, Select, Textarea } from "@lyra/ui";
import { submitRequestAction } from "@/features/portal/actions";
import type { Listing, OwnerPet } from "@/features/portal/queries";
import { PARTS } from "@/features/portal/schemas";
import { addDays, fromLocal, isoWeekday, localToday, minutesToHhmm } from "@/features/scheduling/time";
import { formatAud } from "@/features/services/pricing";

/**
 * Steps 3–7 of the booking request (ADR 0003): services, a preferred time or
 * flexible days, instructions, review, submit. Prices are the salon's
 * estimate for the pet's size; the salon confirms the real time.
 */
type Window = { date: string; part: (typeof PARTS)[number] };
const STEPS = ["services", "when", "notes", "review"] as const;

export function BookingWizard({ pet, listing, payOnline }: { pet: OwnerPet; listing: Listing; payOnline: boolean }) {
  const t = useTranslations("book");
  const portal = useTranslations("portal");
  const salonsT = useTranslations("salons");
  const format = useFormatter();
  const router = useRouter();
  const tz = listing.timezone;
  const today = localToday(tz);
  const [step, setStep] = useState(0);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [mode, setMode] = useState<"specific" | "flexible">("specific");
  const [date, setDate] = useState(addDays(today, 1));
  const [time, setTime] = useState("");
  const [windows, setWindows] = useState<Window[]>([{ date: addDays(today, 1), part: "any" }]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const chosen = listing.services.filter((s) => serviceIds.includes(s.id));
  const price = (s: Listing["services"][number]) => (pet.size && s.sizePrices[pet.size]) || s.priceCents;
  const total = chosen.reduce((sum, s) => sum + price(s), 0);
  const minutes = chosen.reduce((sum, s) => sum + s.minutes, 0);
  const from = chosen.some((s) => s.priceFrom);
  const hours = listing.hours.filter((h) => h.weekday === isoWeekday(date));
  const times = hours.flatMap((h) => {
    const [oh, om] = h.opens.split(":").map(Number);
    const [ch, cm] = h.closes.split(":").map(Number);
    const out: string[] = [];
    for (let m = (oh ?? 0) * 60 + (om ?? 0); m + Math.max(minutes, 30) <= (ch ?? 0) * 60 + (cm ?? 0); m += 30) out.push(minutesToHhmm(m));
    return out;
  });
  const day = (iso: string, style: "long" | "short") => format.dateTime(new Date(`${iso}T00:00:00Z`), { weekday: style, day: "numeric", month: style, timeZone: "UTC" });
  const whenText = mode === "specific" ? (time ? t("specificWhen", { date: day(date, "long"), time }) : "") : portal("when.flexible", { days: format.list(windows.map((w) => portal("when.dayPart", { day: day(w.date, "short"), part: portal(`part.${w.part}`) }))) });
  const priced = (cents: number, isFrom: boolean) => (isFrom ? salonsT("from", { price: formatAud(cents) }) : formatAud(cents));

  function next() {
    setError(null);
    if (step === 0 && !serviceIds.length) return setError(t("errors.service"));
    if (step === 1 && mode === "specific" && !time) return setError(t("errors.time"));
    if (step === 1 && mode === "flexible" && !windows.length) return setError(t("errors.day"));
    setStep(step + 1);
  }
  function submit() {
    setError(null);
    startTransition(async () => {
      const [hh, mm] = time.split(":").map(Number);
      const preferredStart = mode === "specific" && time ? new Date(fromLocal(date, (hh ?? 0) * 60 + (mm ?? 0), tz)).toISOString() : null;
      const r = await submitRequestAction({ slug: listing.slug, ownerPetId: pet.id, serviceIds, preferredStart, windows: mode === "flexible" ? windows : [], notes });
      if (r.ok && r.payUrl) window.location.assign(r.payUrl);
      else if (r.ok) router.push(`/me/requests/${r.id}?new=1`);
      else setError(r.error);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-wrap gap-2" aria-label={t("steps")}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold", i < step ? "bg-mint-tint text-success" : i === step ? "bg-primary text-white" : "bg-surface-2 text-muted")}>
            {i < step ? <Check className="size-4" aria-hidden /> : <span aria-hidden>{i + 3}</span>} {t(`step.${s}`)}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-display text-xl font-semibold text-ink">{t("whatWouldLike", { pet: pet.name })}</legend>
          {listing.services.map((s) => (
            <label key={s.id} className="lift flex cursor-pointer items-center gap-3 rounded-[var(--radius-card)] border-2 border-border bg-surface p-4 has-[:checked]:border-primary has-[:checked]:bg-primary-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
              <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={serviceIds.includes(s.id)} onChange={(e) => setServiceIds(e.target.checked ? [...serviceIds, s.id] : serviceIds.filter((x) => x !== s.id))} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-ink">{s.name}</span>
                <span className="block text-sm text-muted">{[s.description, salonsT("minutes", { count: s.minutes })].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 font-display text-lg font-bold text-ink tabular">{priced(price(s), s.priceFrom)}</span>
            </label>
          ))}
        </fieldset>
      ) : null}

      {step === 1 ? (
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold text-ink">{t("whenSuits")}</h2>
          <div role="radiogroup" aria-label={t("timing")} className="grid grid-cols-2 gap-2 sm:max-w-md">
            {(["specific", "flexible"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn("min-h-11 rounded-full border-2 px-4 text-sm font-bold", mode === m ? "border-primary bg-primary-tint text-ink" : "border-border bg-surface text-muted")}>
                {m === "specific" ? t("specific") : t("flexible")}
              </button>
            ))}
          </div>
          {mode === "specific" ? (
            <div className="grid gap-4 sm:max-w-md sm:grid-cols-2">
              <FormField id="w-date" label={t("date")}>
                {(p) => <Input {...p} type="date" min={today} max={addDays(today, 90)} value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} />}
              </FormField>
              <FormField id="w-time" label={t("time")} hint={times.length ? t("salonHours") : t("salonClosed")}>
                {(p) => (
                  <Select {...p} value={time} onChange={(e) => setTime(e.target.value)} disabled={!times.length}>
                    <option value="">{t("choose")}</option>
                    {times.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {windows.map((w, i) => (
                <div key={i} className="flex flex-wrap items-end gap-3">
                  <FormField id={`w-${i}-date`} label={t("day", { n: i + 1 })}>
                    {(p) => <Input {...p} type="date" min={today} max={addDays(today, 90)} value={w.date} onChange={(e) => setWindows(windows.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} />}
                  </FormField>
                  <FormField id={`w-${i}-part`} label={t("timeOfDay")}>
                    {(p) => (
                      <Select {...p} value={w.part} onChange={(e) => setWindows(windows.map((x, j) => (j === i ? { ...x, part: e.target.value as Window["part"] } : x)))}>
                        {PARTS.map((part) => (
                          <option key={part} value={part}>
                            {portal(`partTitle.${part}`)}
                          </option>
                        ))}
                      </Select>
                    )}
                  </FormField>
                  {windows.length > 1 ? (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setWindows(windows.filter((_, j) => j !== i))}>
                      {t("remove")}
                    </Button>
                  ) : null}
                </div>
              ))}
              {windows.length < 3 ? (
                <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setWindows([...windows, { date: addDays(windows.at(-1)?.date ?? today, 1), part: "any" }])}>
                  {t("addDay")}
                </Button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {step === 2 ? (
        <FormField id="w-notes" label={t("notesLabel", { pet: pet.name })} hint={t("notesHint")}>
          {(p) => <Textarea {...p} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} rows={4} />}
        </FormField>
      ) : null}

      {step === 3 ? (
        <section aria-labelledby="review" className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 id="review" className="font-display text-xl font-semibold text-ink">{t("checkTitle")}</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{t("pet")}</dt>
            <dd className="font-semibold text-ink">{pet.name}</dd>
            <dt className="text-muted">{t("salon")}</dt>
            <dd className="font-semibold text-ink">{listing.name}</dd>
            <dt className="text-muted">{t("services")}</dt>
            <dd className="font-semibold text-ink">{chosen.map((s) => s.name).join(", ")}</dd>
            <dt className="text-muted">{t("when")}</dt>
            <dd className="font-semibold text-ink">{whenText}</dd>
            <dt className="text-muted">{t("about")}</dt>
            <dd className="font-semibold text-ink">{t("minutesLong", { count: minutes })}</dd>
            <dt className="text-muted">{t("estimate")}</dt>
            <dd className="font-display text-2xl font-bold text-ink tabular">{priced(total, from)}</dd>
            {notes ? (
              <>
                <dt className="text-muted">{t("notes")}</dt>
                <dd className="text-ink">{notes}</dd>
              </>
            ) : null}
          </dl>
          <p className="text-sm text-muted">
            {payOnline
              ? t("payNote", { amount: formatAud(total), salon: listing.name })
              : t("requestNote", { salon: listing.name })}
          </p>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {step > 0 ? (
          <Button type="button" variant="secondary" onClick={() => setStep(step - 1)} disabled={pending}>
            <ChevronLeft aria-hidden /> {t("back")}
          </Button>
        ) : null}
        {step < 3 ? (
          <Button type="button" onClick={next}>
            {t("next")} <ChevronRight aria-hidden />
          </Button>
        ) : (
          <Button type="button" size="lg" onClick={submit} disabled={pending}>
            {pending ? t("sending") : payOnline ? t("payAndSend", { amount: formatAud(total) }) : t("send")}
          </Button>
        )}
        {chosen.length ? <span className="text-sm font-semibold text-ink tabular">{t("summary", { price: priced(total, from), minutes })}</span> : null}
      </div>
    </div>
  );
}
