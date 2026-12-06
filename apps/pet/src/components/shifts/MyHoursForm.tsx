"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { saveMyHoursAction } from "@/features/shifts/actions";

/** A groomer's own weekly hours (when the business allows groomers to set them). */
export function MyHoursForm({ slug, locationId, hours }: { slug: string; locationId: string; hours: Array<{ weekday: number; starts: string; ends: string }> }) {
  const t = useTranslations("shift");
  const common = useTranslations("common");
  const format = useFormatter();
  // Weekday 1 (Monday) to 7 (Sunday); 1 January 2024 was a Monday.
  const dayName = (d: number) => format.dateTime(Date.UTC(2024, 0, d), { weekday: "long", timeZone: "UTC" });
  const [state, action, pending] = useActionState(saveMyHoursAction.bind(null, slug, locationId), undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormStatus state={state} saved={t("hoursSaved")} />
      <ul className="flex flex-col gap-2">
        {[1, 2, 3, 4, 5, 6, 7].map((d) => {
          const h = hours.find((x) => x.weekday === d);
          return (
            <li key={d} className="flex flex-wrap items-center gap-3">
              <label className="flex w-36 items-center gap-2 text-sm font-semibold text-ink">
                <input type="checkbox" name={`on-${d}`} defaultChecked={!!h} className="size-5 accent-[var(--primary)]" /> {dayName(d)}
              </label>
              <input type="time" name={`starts-${d}`} defaultValue={h?.starts ?? "09:00"} aria-label={t("dayStart", { day: dayName(d) })} className="h-11 rounded-[var(--radius-control)] border-2 border-border bg-surface px-3 text-sm" />
              <span aria-hidden>–</span>
              <input type="time" name={`ends-${d}`} defaultValue={h?.ends ?? "17:00"} aria-label={t("dayFinish", { day: dayName(d) })} className="h-11 rounded-[var(--radius-control)] border-2 border-border bg-surface px-3 text-sm" />
            </li>
          );
        })}
      </ul>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? common("saving") : t("saveMyHours")}
      </Button>
    </form>
  );
}
