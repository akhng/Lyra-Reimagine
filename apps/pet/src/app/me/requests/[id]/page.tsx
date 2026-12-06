import { Check } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card, cn } from "@lyra/ui";
import { awardText } from "@/components/portal/award-text";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { DAY_TIME } from "@/i18n/dates";
import { titled } from "@/i18n/metadata";
import { Confetti } from "@/components/Confetti";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { CancelRequest } from "@/components/portal/CancelRequest";
import { requestWhen } from "@/components/portal/when";
import { myBookings } from "@/features/portal/queries";
import { ReviewForm } from "@/components/loyalty/ReviewForm";
import { Stars } from "@/components/loyalty/Stars";
import { myLoyalty } from "@/features/loyalty/queries";
import { formatAud } from "@/features/services/pricing";
import { nowMs } from "@/features/scheduling/time";
import { PayRequest } from "@/components/payments/PayRequest";
import { requestPayments } from "@/features/payments/queries";
import { confirmCheckout } from "@/features/payments/service";
import { markRequestNotificationsRead } from "@/features/notifications/queries";

export const generateMetadata = titled("request");

const JOURNEY = ["submitted", "awaiting_review", "confirmed", "in_progress", "completed"] as const;

/** One request: where it's up to, what was asked, and cancel while it's still allowed. */
export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; paid?: string; cancelled?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  // Back from Stripe Checkout: confirm with Stripe now (the webhook may arrive later). Idempotent.
  const justPaid = sp.paid ? await confirmCheckout(id, sp.paid).catch(() => false) : false;
  const [bookings, loyalty] = await Promise.all([myBookings(), myLoyalty()]);
  const r = bookings.requests.find((x) => x.id === id);
  if (!r) notFound();
  // The customer is looking at this request now, so its notices (e.g. "declined") are read.
  await markRequestNotificationsRead(r.id);
  const review = loyalty.reviews.find((v) => v.appointmentId === r.appointmentId);
  const milestone = r.status === "completed" ? loyalty.petAwards.find((a) => a.ownerPetId === r.ownerPetId && a.key.startsWith("grooms_") && r.appointmentStart !== null && Math.abs(Date.parse(a.at) - nowMs()) < 7 * 86_400_000) : undefined;
  const payment = (await requestPayments([r.id])).get(r.id);
  const reached = new Set(r.events.map((e) => e.status));
  const closed = ["cancelled", "rejected", "expired"].includes(r.status);
  const fresh = (sp.new === "1" || justPaid) && ["awaiting_review", "open", "submitted"].includes(r.status);
  const canCancel = ["submitted", "awaiting_review", "open", "accepted"].includes(r.status) || (r.status === "confirmed" && !!r.appointmentStart && Date.parse(r.appointmentStart) - (r.cancellationHours ?? 0) * 3_600_000 > nowMs());
  const [t, award, format, when] = await Promise.all([getTranslations("portal.request"), getTranslations("portal.rewards.award"), getFormatter(), requestWhen(r)]);
  const fmt = (iso: string) => format.dateTime(new Date(iso), { ...DAY_TIME, timeZone: r.timezone });
  const amount = r.estimateCents !== null ? formatAud(r.estimateCents) : "";
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {fresh ? <Confetti /> : null}
      <PageHeader title={t("title", { pet: r.petName, salon: r.businessName })} back={{ href: "/me/bookings", label: t("back") }} actions={<StatusBadge status={r.status} />} />
      {fresh ? (
        <section aria-live="polite" className="animate-pop flex flex-col items-center gap-2 rounded-[32px] bg-glow p-8 text-center">
          <Mascot name="coco" mood="excited" pose="wave" className="w-36" />
          <h2 className="font-display text-3xl font-bold text-ink">{t("freshTitle")}</h2>
          <p className="text-lg text-ink/80">{t("freshBody")}</p>
        </section>
      ) : null}
      {r.status === "draft" ? (
        <section className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-butter-tint p-5">
          <p className="text-lg font-semibold text-ink">
            {sp.paid && !justPaid ? t("stripeWaiting") : t("payPrompt", { salon: r.businessName, amount })}
          </p>
          {sp.cancelled ? <p className="text-sm text-ink">{t("payCancelled")}</p> : null}
          <p className="text-sm text-ink/80">{t("refundNote", { salon: r.businessName })}</p>
          <PayRequest requestId={r.id} label={t("paySecurely", { amount })} />
        </section>
      ) : null}
      {r.status === "confirmed" && r.appointmentStart ? (
        <section className="flex items-center gap-4 rounded-[var(--radius-card)] bg-mint-tint p-5">
          <Mascot name="biscuit" mood="excited" className="w-20 shrink-0" />
          <p className="text-lg font-semibold text-ink">
            {r.groomerName ? t("confirmedWith", { pet: r.petName, when, groomer: r.groomerName }) : t("confirmed", { pet: r.petName, when })}
          </p>
        </section>
      ) : null}
      {r.status === "completed" ? (
        <>
          {milestone ? <Confetti /> : null}
          <section className="flex items-center gap-4 rounded-[var(--radius-card)] bg-mint-tint p-5">
            <Mascot name="coco" mood="proud" className="w-20 shrink-0" />
            <div>
              <p className="text-lg font-semibold text-ink">{t("allDone", { pet: r.petName, salon: r.businessName })}</p>
              {milestone ? <p className="animate-pop mt-1 font-bold text-ink">{awardText(award, milestone.key, r.petName)?.body}</p> : null}
            </div>
          </section>
          {r.appointmentId ? (
            <Card>
              <h2 className="font-display text-xl font-semibold text-ink">{t("yourReview")}</h2>
              <div className="mt-3">
                {review ? (
                  <div className="flex flex-col gap-1">
                    <Stars rating={review.rating} />
                    {review.comment ? <p className="text-ink">{review.comment}</p> : null}
                    {review.reply ? <p className="text-sm text-muted">{t("replied", { salon: r.businessName, reply: review.reply })}</p> : null}
                  </div>
                ) : (
                  <ReviewForm appointmentId={r.appointmentId} petName={r.petName} />
                )}
              </div>
            </Card>
          ) : null}
        </>
      ) : null}
      {r.status === "rejected" ? (
        <section className="flex items-center gap-4 rounded-[var(--radius-card)] bg-coral-tint p-5">
          <Mascot name="luna" mood="sleepy" className="w-20 shrink-0" />
          <p className="font-semibold text-ink">{r.decisionReason ? t("rejectedReason", { salon: r.businessName, reason: r.decisionReason.trim().replace(/[.!?。！？]+$/, "") }) : t("rejected", { salon: r.businessName })}</p>
        </section>
      ) : null}

      {!closed ? (
        <Card>
          <h2 className="font-display text-xl font-semibold text-ink">{t("progress")}</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {JOURNEY.map((j) => {
              const done = reached.has(j);
              const event = r.events.findLast((e) => e.status === j);
              return (
                <li key={j} className="flex items-center gap-3">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", done ? "bg-primary text-white" : "bg-surface-2 text-muted")}>{done ? <Check className="size-4" aria-hidden /> : null}</span>
                  <span className={cn("font-semibold", done ? "text-ink" : "text-muted")}>
                    {t(`journey.${j}`)}
                    <span className="sr-only">{done ? t("done") : t("notYet")}</span>
                  </span>
                  {event ? <span className="ml-auto text-xs text-muted tabular">{fmt(event.at)}</span> : null}
                </li>
              );
            })}
          </ol>
        </Card>
      ) : null}

      <Card>
        <h2 className="font-display text-xl font-semibold text-ink">{t("details")}</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted">{t("services")}</dt>
          <dd className="font-semibold text-ink">{r.services.join(", ")}</dd>
          <dt className="text-muted">{t("when")}</dt>
          <dd className="font-semibold text-ink">{when}</dd>
          <dt className="text-muted">{t("estimate")}</dt>
          <dd className="font-semibold text-ink">{r.estimateCents !== null ? t(r.estimateFrom ? "estimateFrom" : "estimateValue", { price: amount, minutes: r.minutes }) : t("minutesOnly", { minutes: r.minutes })}</dd>
          {payment && payment.status !== "pending" && payment.status !== "expired" && payment.status !== "failed" ? (
            <>
              <dt className="text-muted">{t("payment")}</dt>
              <dd className="font-semibold text-ink">{t(payment.status === "paid" ? "paid" : payment.status === "refunded" ? "refunded" : "refundPending", { amount: formatAud(payment.amount) })}</dd>
            </>
          ) : null}
          {r.notes ? (
            <>
              <dt className="text-muted">{t("yourNotes")}</dt>
              <dd className="text-ink">{r.notes}</dd>
            </>
          ) : null}
        </dl>
        {canCancel ? (
          <div className="mt-5">
            <CancelRequest id={r.id} confirmed={r.status === "confirmed"} />
          </div>
        ) : null}
        {r.status === "confirmed" && !canCancel ? <p className="mt-4 text-sm text-muted">{t("insideWindow", { hours: r.cancellationHours ?? 0, salon: r.businessName })}</p> : null}
      </Card>
    </div>
  );
}
