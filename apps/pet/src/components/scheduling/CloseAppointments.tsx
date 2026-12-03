"use client";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Card, CardTitle } from "@lyra/ui";
import { setAppointmentStatusAction } from "@/features/scheduling/actions";
import { closingOptions } from "@/features/scheduling/closing";
import type { AppointmentStatus } from "@/features/scheduling/schemas";

export type ClosingItem = { id: string; status: AppointmentStatus; title: string; when: string };

const LABEL: Partial<Record<AppointmentStatus, string>> = { completed: "Completed", no_show: "No-show" };
const SHOWN = 6;

/**
 * Finished appointments nobody closed, at the top of the dashboard. Marking them completed is what
 * counts them in revenue, loyalty points and visit history, so it's one tap here.
 */
export function CloseAppointments({ slug, items, calendarHref }: { slug: string; items: ClosingItem[]; calendarHref: string }) {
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
      else setErrors((e) => ({ ...e, [id]: res.error ?? "That didn't work. Please try again." }));
    });
  const more = items.length - SHOWN;
  return (
    <Card aria-labelledby="close-title" className="border-warning/50 bg-warning-tint">
      <CardTitle id="close-title">
        {items.length === 1 ? "1 finished appointment to close" : `${items.length} finished appointments to close`}
      </CardTitle>
      <p className="mt-1 text-sm text-text">
        These have finished but aren&apos;t marked <strong>completed</strong>. Until they are, they don&apos;t count towards revenue, loyalty points or the pet&apos;s visit history.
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
                <Button key={s} type="button" variant={s === "completed" ? "primary" : "secondary"} disabled={pending && busy === a.id} onClick={() => close(a.id, s)} aria-label={`Mark ${a.title} ${LABEL[s]?.toLowerCase()}`}>
                  {s === "completed" ? <CheckCircle2 className="size-4" aria-hidden /> : null} {LABEL[s]}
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
          {more} more on the calendar
        </Link>
      ) : null}
    </Card>
  );
}
