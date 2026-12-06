import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge, buttonVariants, EmptyState } from "@lyra/ui";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { DATE_TIME, DAY_LONG } from "@/i18n/dates";
import { titled } from "@/i18n/metadata";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { requestWhen } from "@/components/portal/when";
import { myBookings } from "@/features/portal/queries";
import { ACTIVE_REQUEST } from "@/features/portal/schemas";
import { nowMs } from "@/features/scheduling/time";
import { getSessionUser } from "@lyra/platform/auth/session";
import { GuestBookings } from "@/components/guest/GuestPages";

export const generateMetadata = titled("bookings");

/** Requests waiting for a reply, upcoming appointments and grooming history, across every salon. */
export default async function Bookings() {
  if (!(await getSessionUser())) return <GuestBookings />;
  const { requests, appointments } = await myBookings();
  const [t, titles, format] = await Promise.all([getTranslations("portal.bookings"), getTranslations("titles"), getFormatter()]);
  const fmt = (iso: string, tz: string) => format.dateTime(new Date(iso), { ...DATE_TIME, timeZone: tz });
  const now = nowMs();
  const waiting = requests.filter((r) => ACTIVE_REQUEST.includes(r.status));
  const upcoming = appointments.filter((a) => Date.parse(a.startsAt) > now && !["cancelled", "no_show", "completed"].includes(a.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const history = appointments.filter((a) => a.status === "completed");
  const closed = requests.filter((r) => ["rejected", "cancelled", "expired"].includes(r.status)).slice(0, 10);
  const waitingWhen = await Promise.all(waiting.map((r) => requestWhen(r)));
  const requestFor = (appointmentStart: string, petName: string) => requests.find((r) => r.appointmentStart === appointmentStart && r.petName === petName);
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={titles("bookings")} description={t("description")} actions={<Link href="/me/book" className={buttonVariants()}>{t("bookAGroom")}</Link>} />
      <section aria-labelledby="waiting" className="flex flex-col gap-3">
        <h2 id="waiting" className="font-display text-2xl font-semibold text-ink">{t("waiting")}</h2>
        {waiting.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {waiting.map((r, i) => (
              <li key={r.id}>
                <Link href={`/me/requests/${r.id}`} className="lift flex h-full flex-col gap-1 rounded-[var(--radius-card)] bg-butter-tint p-4 shadow-[var(--shadow-card)]">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-semibold text-ink">{r.petName} · {r.businessName}</span>
                    <StatusBadge status={r.status} />
                  </span>
                  <span className="text-sm text-ink/80">{r.services.join(", ")}</span>
                  <span className="text-sm text-ink/80">{waitingWhen[i]}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("noneWaiting")}</p>
        )}
      </section>
      <section aria-labelledby="upcoming" className="flex flex-col gap-3">
        <h2 id="upcoming" className="font-display text-2xl font-semibold text-ink">{t("upcoming")}</h2>
        {upcoming.length ? (
          <ul className="flex flex-col gap-2">
            {upcoming.map((a) => {
              const r = requestFor(a.startsAt, a.petName);
              const body = (
                <>
                  <span className="w-36 shrink-0 font-bold text-ink tabular">{fmt(a.startsAt, a.timezone)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{a.petName} · {a.businessName}</span>
                    <span className="block text-sm text-muted">{[a.services.join(", "), a.groomerName ? t("withGroomer", { name: a.groomerName }) : null].filter(Boolean).join(" · ")}</span>
                  </span>
                  <Badge tone="success">{t("confirmed")}</Badge>
                </>
              );
              return (
                <li key={a.id}>
                  {r ? (
                    <Link href={`/me/requests/${r.id}`} className="lift flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]">{body}</Link>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState art={<Mascot name="biscuit" mood="happy" className="w-24" />} title={t("nothingTitle")} description={t("nothingBody")} action={<Link href="/me/book" className={buttonVariants()}>{t("bookAGroom")}</Link>} />
        )}
      </section>
      <section id="history" aria-labelledby="history-title" className="flex flex-col gap-3">
        <h2 id="history-title" className="font-display text-2xl font-semibold text-ink">{t("history")}</h2>
        {history.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {history.map((a) => {
              const req = requests.find((r) => r.appointmentId === a.id);
              const body = (
                <>
                  <Mascot name="mochi" mood="proud" pose="peek" className="w-12 shrink-0" />
                  <span>
                    <span className="block font-semibold text-ink">{a.petName} · {a.services.join(", ")}</span>
                    <span className="block text-sm text-ink/80">{format.dateTime(new Date(a.startsAt), { ...DAY_LONG, timeZone: a.timezone })} · {a.businessName}</span>
                  </span>
                </>
              );
              return (
                <li key={a.id}>
                  {req ? (
                    <Link href={`/me/requests/${req.id}`} className="lift flex items-center gap-3 rounded-[var(--radius-card)] bg-mint-tint p-4">{body}</Link>
                  ) : (
                    <div className="flex items-center gap-3 rounded-[var(--radius-card)] bg-mint-tint p-4">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("historyEmpty")}</p>
        )}
      </section>
      {closed.length ? (
        <section aria-labelledby="closed" className="flex flex-col gap-2">
          <h2 id="closed" className="font-display text-lg font-semibold text-ink">{t("closed")}</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {closed.map((r) => (
              <li key={r.id}>
                <Link href={`/me/requests/${r.id}`} className="inline-flex min-h-11 items-center gap-2 hover:underline">
                  <StatusBadge status={r.status} /> {r.petName} · {r.businessName}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
