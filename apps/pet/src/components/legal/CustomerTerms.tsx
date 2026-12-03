import Link from "next/link";
import type { LegalDetails } from "@/features/legal/details";
import { Detail } from "./LegalDocument";

/** Customer terms, from docs/legal/customer-terms-draft.md (ADR 0004). Keep both in step. */
export function CustomerTerms({ details, governingState }: { details: LegalDetails; governingState: string }) {
  return (
    <>
      <h2>1. What Lyra Pet does</h2>
      <p>Lyra Pet lets you find salons and send them booking requests. The salon provides the grooming, and your contract for the grooming is with the salon. Lyra Pet is not the groomer.</p>

      <h2>2. Requests and confirmation</h2>
      <p>2.1 A request is not a booking until the salon confirms a groomer and time.</p>
      <p>2.2 The salon may decline a request. A request that isn&apos;t confirmed in time expires.</p>

      <h2>3. Paying</h2>
      <p>3.1 Some salons take payment in full when you send a request. The amount shown before you pay is the salon&apos;s estimate for the services you chose.</p>
      <p>3.2 You pay the salon. Payments are processed securely by Stripe. Lyra Pet never sees or stores your card details.</p>
      <p>3.3 Lyra Pet charges you no booking fee. The salon may pay Lyra Pet a service fee out of the amount you pay; this never changes your price.</p>
      <p>3.4 If the final price at the appointment differs from the estimate (for example, extra time for a matted coat), the salon will explain why, and any difference is settled with the salon.</p>

      <h2>4. Refunds</h2>
      <p>4.1 You are refunded in full, automatically, if:</p>
      <ul>
        <li>the salon declines your request;</li>
        <li>your request expires before it&apos;s confirmed; or</li>
        <li>you cancel before the salon confirms, or after confirmation but outside the salon&apos;s cancellation window shown with your booking.</li>
      </ul>
      <p>4.2 Refunds go back to the card you paid with. They usually appear within 5–10 business days, depending on your bank.</p>
      <p>4.3 For cancellations inside the salon&apos;s cancellation window, or for problems with the grooming itself, contact the salon. You also have rights under the Australian Consumer Law that can&apos;t be excluded. These terms don&apos;t limit them.</p>

      <h2>5. Your pet&apos;s information</h2>
      <p>You&apos;ll give accurate information about your pet&apos;s health, behaviour and needs so the groomer can care for them safely. The salon sees the details it needs for your booking.</p>

      <h2>6. Privacy</h2>
      <p>
        We handle your personal information in line with our <Link href="/privacy">Privacy Policy</Link>. We share your name, contact details and pet information only with salons you send requests to.
      </p>

      <h2>7. Messages</h2>
      <p>You can message salons through Lyra Pet, with or without a booking. Your messages are seen by the salon&apos;s team: its owner, managers and front desk, and your groomer while they have a booking with you. Until you&apos;ve paid for a booking through Lyra Pet, phone numbers, emails and links in messages are hidden. Be respectful; either side can block or report a conversation.</p>

      <h2>8. General</h2>
      <p>These terms are governed by the laws of {governingState}, Australia.</p>
      <p>
        Questions about these terms: <Detail value={details.contactEmail} placeholder="CONTACT EMAIL" />.
      </p>
    </>
  );
}
