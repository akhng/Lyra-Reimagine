import type { Metadata } from "next";
import { Card, CardTitle } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { CloseBusinessForm } from "@/components/closure/CloseBusinessForm";
import { PageHeader } from "@/components/PageHeader";
import { closureSummary } from "@/features/closure/queries";
import { formatAud } from "@/features/services/pricing";

export const metadata: Metadata = { title: "Close the business" };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Closing the business (ADR 0011): what happens, what to do first, then confirm. Owners only. */
export default async function CloseBusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const back = { href: `/b/${slug}/settings`, label: "Settings" };
  if (!can(role, "business.close")) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader title="Close the business" back={back} />
        <Card><p className="text-ink">Only an owner can close the business.</p></Card>
      </div>
    );
  }
  const s = await closureSummary(business.id);
  const when = (iso: string) => new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: business.timezone }).format(new Date(iso));
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Close the business" description={`Stop trading as ${business.name} on Lyra Pet.`} back={back} />

      <Card className="flex flex-col gap-3">
        <CardTitle>What happens when you close</CardTitle>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink">
          <li>Your listing comes down straight away, and nobody can book, request or message {business.name}.</li>
          <li>
            {s.requests > 0
              ? `${plural(s.requests, "upcoming request or booking", "upcoming requests and bookings")} made through Lyra Pet ${s.requests === 1 ? "is" : "are"} cancelled, and we tell the ${s.requests === 1 ? "customer" : "customers"} in the app and by email.`
              : "There are no upcoming requests or bookings made through Lyra Pet to cancel."}
            {s.refunds > 0 ? ` ${plural(s.refunds, "customer who paid is", "customers who paid are")} refunded in full (${formatAud(s.refundCents)} from your Stripe account).` : ""}
          </li>
          <li>{s.staff > 0 ? `${plural(s.staff, "team member loses", "team members lose")} access.` : "Your team list has no one else to remove."} Other owners keep access to the records.</li>
          <li>Your records stay: past appointments, customers, payments, statements and tax invoices. You can still see them, and should keep what you need for tax (generally five years).</li>
          <li>Closing can&apos;t be undone in the app. To trade again, contact us or start a new business.</li>
        </ul>
      </Card>

      {s.unlinked.length > 0 ? (
        <Card className="flex flex-col gap-3" aria-labelledby="unlinked-title">
          <CardTitle id="unlinked-title">Tell these customers yourself</CardTitle>
          <p className="text-sm text-muted">You booked these appointments yourself, so Lyra Pet can&apos;t tell the customers. They&apos;ll be cancelled when you close. Contact them first:</p>
          <ul className="divide-y divide-border text-sm">
            {s.unlinked.map((a) => (
              <li key={`${a.startsAt}-${a.customer}-${a.pet}`} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
                <span><span className="font-semibold">{a.customer}</span> · {a.pet} · <span className="tabular">{when(a.startsAt)}</span></span>
                <span className="text-muted">{[a.phone, a.email].filter(Boolean).join(" · ") || "No contact details"}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {s.toClose > 0 ? (
        <p role="note" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
          {plural(s.toClose, "finished appointment isn't", "finished appointments aren't")} marked completed yet. Mark {s.toClose === 1 ? "it" : "them"} on the dashboard first if you want {s.toClose === 1 ? "it" : "them"} in your revenue and customers&apos; visit history.
        </p>
      ) : null}

      <Card className="flex flex-col gap-4">
        <CardTitle>Close {business.name}</CardTitle>
        <CloseBusinessForm slug={slug} name={business.name} />
      </Card>
    </div>
  );
}
