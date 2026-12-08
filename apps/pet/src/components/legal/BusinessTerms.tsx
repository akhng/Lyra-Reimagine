import Link from "next/link";
import type { LegalDetails } from "@/features/legal/details";
import { Detail } from "./LegalDocument";

/** Business terms, from docs/legal/business-terms-draft.md (ADR 0004). Keep both in step. */
export function BusinessTerms({ details, governingState }: { details: LegalDetails; governingState: string }) {
  return (
    <>
      <h2>1. The service</h2>
      <p>1.1 Lyra Pet provides software for running a pet grooming business, and a marketplace where pet owners (&ldquo;Customers&rdquo;) can find your salon and send booking requests.</p>
      <p>1.2 Using Lyra Pet is free. There is no subscription or setup fee. We earn a service fee only on bookings paid through the app, and there is no service fee at all for your first 3 months (clause 4).</p>
      <p>1.3 You provide the grooming services, and you alone are responsible for them, for your staff, and for your dealings with Customers. Lyra Pet is not a party to the contract between you and a Customer.</p>

      <h2>2. Your account</h2>
      <p>2.1 You must give accurate business details, including your ABN and GST status, and keep them up to date.</p>
      <p>2.2 You are responsible for everyone you invite to your account and for what they do in it. Give staff only the access they need.</p>

      <h2>3. Online payments</h2>
      <p>
        3.1 <strong>Stripe.</strong> To take payments through Lyra Pet, you must open and keep a Stripe account through our Stripe Connect onboarding and accept Stripe&apos;s terms (the <a href="https://stripe.com/au/legal/connect-account" rel="noopener noreferrer">Stripe Connected Account Agreement</a>). Stripe, not Lyra Pet, processes payments and pays out to your bank account. Your salon is shown on the Lyra Pet marketplace, and Customers can send you requests, only while your Stripe account can take card payments. Without Stripe you can still use Lyra Pet, free, for appointments you create yourself.
      </p>
      <p>3.2 <strong>Merchant of record.</strong> Payments are made to your Stripe account in your business name. You are the seller and the merchant of record. You are responsible for your prices, the tax invoice or receipt you give the Customer, and for GST on your services.</p>
      <p>3.3 <strong>Payment in full at booking.</strong> Customers pay the full estimated price shown on your listing when they send a request. The request reaches you only after payment succeeds.</p>
      <p>3.4 <strong>Price changes.</strong> If the final price at the appointment differs from the amount paid (for example, extra time for a matted coat), you settle the difference with the Customer directly. Lyra Pet&apos;s fee is not charged on amounts settled outside the app.</p>
      <p>3.5 <strong>Stripe&apos;s fees.</strong> Stripe charges its card processing fees to your Stripe account. These are separate from Lyra Pet&apos;s service fee.</p>

      <h2>4. Lyra Pet service fee</h2>
      <p>
        4.1 <strong>Free for your first 3 months.</strong> There is no service fee on bookings paid through Lyra Pet during the first 3 months after you create your business account (the &ldquo;Introductory Period&rdquo;). It ends 3 calendar months after the date your business account was created; Manage Payments shows the date. The fee for a booking depends on when the Customer pays: payments made during the Introductory Period carry no fee, even if the appointment is later. Each business gets one Introductory Period: a new account opened for the same business doesn&apos;t start another.
      </p>
      <p>
        4.2 <strong>After the Introductory Period,</strong> for each booking a Customer pays through Lyra Pet, you pay a service fee of <strong>5% of the amount paid, including GST, with a minimum of $1.50 per booking</strong>. The fee is never more than half the amount paid.
      </p>
      <p>4.3 The fee is deducted automatically from each payment, as an application fee through Stripe, at the time of payment. You receive the payment less the service fee and Stripe&apos;s fees. Stripe&apos;s fees still apply during the Introductory Period (clause 3.5).</p>
      <p>4.4 Refunds. If a paid booking is refunded in full because:</p>
      <ul>
        <li>you decline the request,</li>
        <li>the request expires before it is accepted, or</li>
        <li>the Customer cancels before the appointment in line with your cancellation policy,</li>
      </ul>
      <p>then any service fee charged on it is returned to you in full.</p>
      <p>4.5 No fee on your own appointments. There is no fee on appointments you create yourself for your own customers. Customers who find you through the Lyra Pet marketplace book and pay through the app.</p>
      <p>4.6 Tax invoices. Each month we provide a tax invoice for the service fees in Manage Payments, with your statement of payments and refunds.</p>
      <p>4.7 Changes to the fee. We may change the fee by giving you at least 30 days&apos; notice. We won&apos;t shorten an Introductory Period that has already started. If you don&apos;t agree to a change, you can stop taking online payments or close your account before the change takes effect.</p>

      <h2>5. Refunds, cancellations and disputes</h2>
      <p>5.1 Lyra Pet automatically refunds the Customer in full if a paid request is declined, expires, or is cancelled by the Customer where your cancellation policy allows it (before confirmation, or before your cancellation window starts).</p>
      <p>5.2 You must honour the cancellation policy shown on your listing. You must also give Customers the remedies they are entitled to under the Australian Consumer Law, which cannot be excluded.</p>
      <p>5.3 You are responsible for chargebacks and disputes on payments to your Stripe account, as set out in Stripe&apos;s terms. Where a refund or chargeback relates to a booking, any service fee charged on it is returned.</p>

      <h2>6. Your obligations</h2>
      <p>6.1 You will keep your listing accurate, including services, prices, hours and policies. You will respond to requests promptly.</p>
      <p>6.2 You will comply with applicable laws, including the Australian Consumer Law, the Privacy Act 1988 (Cth) where it applies to you, animal welfare laws, and the Spam Act 2003 (Cth) for marketing messages.</p>
      <p>6.3 You won&apos;t use Lyra Pet to take bookings off the platform to avoid the service fee for Customers who found you through the Lyra Pet marketplace.</p>

      <h2>7. Messages with customers</h2>
      <p>7.1 Customers can message your salon through Lyra Pet. Your owners, managers and front desk can read every conversation with your salon; a groomer can read a conversation while they have a booking for that customer. Tell your staff that their messages are visible to owners and managers.</p>
      <p>7.2 Until a customer has paid for a booking through Lyra Pet, phone numbers, emails and links in messages are hidden. You agree not to use messages to move bookings that customers found through the Lyra Pet marketplace off the app to avoid the service fee.</p>
      <p>7.3 Messages are customer personal information: use them only to provide your services, and keep them confidential.</p>

      <h2>8. Data and privacy</h2>
      <p>
        8.1 You own your business data. We process it to provide the service, in line with our <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <p>8.2 Customer contact details are shared with you only for bookings with your salon.</p>

      <h2>9. Liability</h2>
      <p>9.1 Nothing in these terms excludes rights you have under the Australian Consumer Law that cannot be excluded.</p>
      <p>9.2 Subject to clause 9.1, our total liability to you in any 12 months is limited to the service fees you paid us in that period. We are not liable for indirect or consequential loss.</p>

      <h2>10. Ending the agreement</h2>
      <p>10.1 You can close your business at any time under Settings, Close the business. Upcoming bookings made through Lyra Pet are cancelled, customers who paid are refunded in full, and we tell those customers. You remain responsible for telling customers you booked yourself. Your records stay available to your business&apos;s owners.</p>
      <p>10.2 We may suspend or close an account that breaches these terms, with notice where reasonable.</p>

      <h2>11. General</h2>
      <p>These terms are governed by the laws of {governingState}, Australia. We may update these terms with at least 30 days&apos; notice for material changes.</p>
      <p>
        Questions about these terms: <Detail value={details.contactEmail} placeholder="CONTACT EMAIL" />.
      </p>
    </>
  );
}
