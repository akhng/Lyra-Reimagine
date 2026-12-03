import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardTitle } from "@lyra/ui";
import { requireUser } from "@lyra/platform/auth/session";
import { myClosedBusinesses } from "@lyra/platform/tenancy/context";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";
import { DeletionFacts } from "@/components/account/DeletionFacts";
import { PageHeader } from "@/components/PageHeader";
import { deletionSummary } from "@/features/account/queries";
import { deletionBlocker } from "@/features/account/schemas";
import { legalDetails } from "@/features/legal/details";

export const metadata: Metadata = { title: "Your account" };

const when = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso));

/** Account details and deletion (ADR 0009). Everyone signed in reaches it from /me, staff included. */
export default async function AccountPage() {
  const [user, summary, closed] = await Promise.all([requireUser(), deletionSummary(), myClosedBusinesses()]);
  const blocker = deletionBlocker(summary);
  const contact = legalDetails().contactEmail;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Your account" description={<>Signed in as <strong className="text-text">{user.email}</strong></>} back={{ href: "/me", label: "Home" }} />

      {closed.length > 0 ? (
        <Card className="flex flex-col gap-3" aria-labelledby="closed-title">
          <CardTitle id="closed-title">Closed businesses</CardTitle>
          <p className="text-sm text-muted">Statements and tax invoices from businesses you closed. Save what you need before deleting your account: you can&apos;t see them afterwards.</p>
          <ul className="flex flex-col gap-2">
            {closed.map((b) => (
              <li key={b.slug}>
                <Link href={`/me/records/${b.slug}`} className="inline-flex min-h-11 items-center font-medium text-primary-text underline underline-offset-2">
                  {b.name} records
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-5">
        <div>
          <CardTitle>Delete your account</CardTitle>
          <p className="mt-1 text-sm text-muted">Deleting your account signs you out everywhere and can&apos;t be undone.</p>
        </div>
        <DeletionFacts />

        {summary.cancels > 0 || summary.staying.length > 0 || summary.staffOf > 0 ? (
          <div className="flex flex-col gap-2 rounded-[var(--radius-control)] bg-surface-2 p-4 text-sm">
            <h3 className="font-display font-semibold text-ink">Your bookings and teams</h3>
            {summary.cancels > 0 ? (
              <p>
                {summary.cancels === 1 ? "1 request or booking" : `${summary.cancels} requests or bookings`} will be cancelled. Anything you paid for them through Lyra Pet is refunded in full.
              </p>
            ) : null}
            {summary.staying.length > 0 ? (
              <>
                <p>These bookings are inside the salon&apos;s cancellation window, so they stay booked. Contact the salon if you can&apos;t make it:</p>
                <ul className="list-disc pl-5">
                  {summary.staying.map((b) => (
                    <li key={`${b.salon}-${b.startsAt}`}>
                      {b.salon}, {when(b.startsAt, b.timezone)}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {summary.staffOf > 0 ? <p>You&apos;ll be removed from {summary.staffOf === 1 ? "the salon team you belong to" : `the ${summary.staffOf} salon teams you belong to`}.</p> : null}
          </div>
        ) : null}

        {blocker ? (
          <p role="alert" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
            {blocker}{" "}
            {contact ? (
              <>
                Email{" "}
                <a href={`mailto:${contact}`} className="font-medium text-primary-text underline underline-offset-2">
                  {contact}
                </a>
                .
              </>
            ) : null}
          </p>
        ) : (
          <DeleteAccountForm />
        )}
      </Card>
    </div>
  );
}
