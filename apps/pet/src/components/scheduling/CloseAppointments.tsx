"use client";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Card, CardTitle } from "@lyra/ui";
import { setAppointmentStatusAction } from "@/features/scheduling/actions";
import { closingOptions } from "@/features/scheduling/closing";
import type { AppointmentStatus } from "@/features/scheduling/schemas";
import { apptStatusText, statusLowerText } from "@/components/staff-text";

export type ClosingItem = { id: string; status: AppointmentStatus; title: string; when: string };

const SHOWN = 6;

/**
 * Finished appointments nobody closed, at the top of the dashboard. Marking them completed is what
 * counts them in revenue, loyalty points and visit history, so it's one tap here.
 */
export function CloseAppointments({ slug, items, calendarHref }: { slug: string; items: ClosingItem[]; calendarHref: string }) {
  const t = useTranslations("staff.dashboard.close");
  const staff = useTranslations("staff");
  const sched = useTranslations("sched");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const close = (id: string, status: AppointmentStatus) =>
    start(async () => {
      setBusy(id);
      const res = await setAppointmentStatusAction(slug, { id, status });
      setBusy(null);
      if (res.ok) router.refresh();
      else setErrors((e) => ({ ...e, [id]: res.error ?? t("failed") }));
    });
  const more = items.length - SHOWN;
  return (
    <Card aria-labelledby="close-title" className="border-warning/50 bg-warning-tint">
      <CardTitle id="close-title">
        {t("title", { count: items.length })}
      </CardTitle>
      <p className="mt-1 text-sm text-text">
        {t.rich("body", { strong: (c) => <strong>{c}</strong> })}
      </p>
      <ul className="mt-4 flex flex-col divide-y divide-border rounded-[var(--radius-control)] bg-surface">
        {items.slice(0, SHOWN).map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
            <Link href={`/b/${slug}/appointments/${a.id}`} className="min-w-0 text-sm hover:underline">
              <span className="block font-semibold text-text">{a.title}</span>
              <span className="block text-muted">{a.when}</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {closingOptions(a.status).map((s) => (
                <Button key={s} type="button" variant={s === "completed" ? "primary" : "secondary"} disabled={pending && busy === a.id} onClick={() => close(a.id, s)} aria-label={t("mark", { title: a.title, status: statusLowerText(sched, s) })}>
                  {s === "completed" ? <CheckCircle2 className="size-4" aria-hidden /> : null} {apptStatusText(staff, s)}
                </Button>
              ))}
            </div>
            {errors[a.id] ? (
              <p role="alert" className="w-full text-sm text-danger">
                {errors[a.id]}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <Link href={calendarHref} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary-text hover:underline">
          {t("more", { count: more })}
        </Link>
      ) : null}
    </Card>
  );
}
