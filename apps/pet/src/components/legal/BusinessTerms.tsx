import Link from "next/link";
import type { LegalDetails } from "@/features/legal/details";
import { Detail } from "./LegalDocument";

/** Business terms, from docs/legal/business-terms-draft.md (ADR 0004, ADR 0017), with the same clause numbers. Keep both in step. */
export function BusinessTerms({ details, governingState }: { details: LegalDetails; governingState: string }) {
  return (
    <>
      <h2>1. The service</h2>
      <p>1.1 Lyra Pet provides software for running a pet grooming business, and a marketplace where pet owners (&ldquo;<strong>Customers</strong>&rdquo;) can find your salon and send booking requests.</p>
      <p>1.2 Joining Lyra Pet is free. There is no subscription or setup fee. We earn a service fee only on bookings paid through the app, and there is no service fee at all for your first 3 months (clause 4).</p>
      <p>1.3 You provide the grooming services, and you alone are responsible for them, for your staff, and for your dealings with Customers. Lyra Pet is not a party to the contract between you and a Customer.</p>

      <h2>2. Your account</h2>
      <p>2.1 You must give accurate business details, including your legal name, ABN and GST status, and keep them up to date.</p>
      <p>2.2 You are responsible for everyone you invite to your account and for what they do in it. Give staff only the access they need.</p>
      <p>2.3 <strong>Tax reporting.</strong> You agree that we may collect and report to the Australian Taxation Office information about you and payments made through Lyra Pet, where we are required to do so by law.</p>

      <h2>3. Online payments</h2>
      <p>3.1 <strong>Stripe.</strong> To take payments through Lyra Pet, you must open and keep a Stripe account through our Stripe Connect onboarding and accept Stripe&apos;s terms (<a href="https://stripe.com/au/legal/connect-account" rel="noopener noreferrer">the Stripe Connected Account Agreement</a>). Stripe, not Lyra Pet, processes payments and pays out to your bank account. Your salon is shown on the Lyra Pet marketplace, and Customers can send you requests, only while your Stripe account can take card payments. Without Stripe you can still use Lyra Pet, free, for appointments you create yourself.</p>
      <p>3.2 <strong>Merchant of record.</strong> Payments are made to your Stripe account in your business name. You are the seller and the merchant of record. You are responsible for your prices, the tax invoice or receipt you give the Customer, and for GST on your services.</p>
      <p>3.3 <strong>Payment in full at booking.</strong> Customers pay the full estimated price shown on your listing when they send a request. The request reaches you only after payment succeeds.</p>
      <p>3.4 <strong>Prices and price changes.</strong> Your listed prices must be genuine prices for the service described. Where the final price may depend on the pet (for example, its size or the condition of its coat), you must list it as a &ldquo;from&rdquo; price, and you may charge more only for reasons you could not reasonably assess at booking, explaining them to the Customer before you do the work. You settle any difference with the Customer directly, and Lyra Pet&apos;s fee is not charged on amounts settled outside the app. We may remove services or listings with prices we reasonably consider misleading.</p>
      <p>3.5 <strong>Stripe&apos;s fees.</strong> Stripe charges its card processing fees to your Stripe account. These are separate from Lyra Pet&apos;s service fee.</p>
      <p>3.6 <strong>Your authority.</strong> You authorise us, through Stripe Connect, to create payments on your Stripe account for bookings made through Lyra Pet, to deduct the service fee, and to issue full refunds to Customers from your Stripe account in the circumstances set out in clauses 4.4, 5.1 and 10. You must keep enough funds or a valid payment method with Stripe to cover those refunds.</p>

      <h2>4. Lyra Pet service fee</h2>
      <p>4.1 <strong>Free for your first 3 months.</strong> There is no service fee on bookings paid through Lyra Pet during the first 3 months after you create your business account (the &ldquo;<strong>Introductory Period</strong>&rdquo;). It ends 3 calendar months after the date your business account was created; Manage Payments shows the date. The fee for a booking depends on when the Customer pays: payments made during the Introductory Period carry no fee, even if the appointment is later. Each business gets one Introductory Period: a new account opened for the same business doesn&apos;t start another. The &ldquo;same business&rdquo; means the same legal entity, ABN or trading business. If we reasonably determine that an account is for a business that has already had an Introductory Period, we may end the new account&apos;s Introductory Period by notice, and the standard fee applies to bookings paid after that notice.</p>
      <p>4.2 <strong>After the Introductory Period,</strong> for each booking a Customer pays through Lyra Pet, you pay a service fee of <strong>5% of the amount paid, or $1.50 if that is greater, but never more than half of the amount paid</strong>. The fee includes GST.</p>
      <p>4.3 The fee is deducted automatically from each payment, as an application fee through Stripe, at the time of payment. You receive the payment less the service fee and Stripe&apos;s fees. Stripe&apos;s fees still apply during the Introductory Period (clause 3.5).</p>
      <p>4.4 <strong>Refunds.</strong> If a paid booking is refunded in full because:</p>
      <ul>
        <li>you decline the request,</li>
        <li>the request expires before it is accepted, or</li>
        <li>the Customer cancels before the appointment in line with your cancellation policy,</li>
      </ul>
      <p>then any service fee charged on it is returned to you in full.</p>
      <p>4.5 <strong>No fee on your own appointments.</strong> There is no fee on appointments you create yourself for your own customers. Customers who find you through the Lyra Pet marketplace book and pay through the app.</p>
      <p>4.6 <strong>Tax invoices.</strong> Each month we provide a tax invoice for the service fees in Manage Payments, with your statement of payments and refunds.</p>
      <p>4.7 <strong>Changes to the fee.</strong> We may change the fee only as set out in clause 12.2. We won&apos;t shorten an Introductory Period that has already started.</p>

      <h2>5. Refunds, cancellations and disputes with Customers</h2>
      <p>5.1 Lyra Pet automatically refunds the Customer in full if a paid request is declined, expires, or is cancelled by the Customer where your cancellation policy allows it (before confirmation, or before your cancellation window starts).</p>
      <p>5.2 Your cancellation policy must be reasonable and clearly shown on your listing, and you must honour it. You must also give Customers the remedies they are entitled to under the Australian Consumer Law, which cannot be excluded.</p>
      <p>5.3 You are responsible for chargebacks and disputes on payments to your Stripe account, as set out in Stripe&apos;s terms. Where a refund or chargeback relates to a booking, any service fee charged on it is returned.</p>

      <h2>6. Your obligations</h2>
      <p>6.1 You will keep your listing accurate, including services, prices, hours and policies. You will respond to requests promptly. You won&apos;t post, buy or incentivise fake or misleading reviews.</p>
      <p>6.2 You will comply with applicable laws, including the Australian Consumer Law, the Privacy Act 1988 (Cth) where it applies to you, animal welfare laws (including the Prevention of Cruelty to Animals Act 1986 (Vic) and any replacement legislation, and equivalent laws in other states and territories), and the Spam Act 2003 (Cth) for marketing messages.</p>
      <p>6.3 <strong>Marketplace Customers.</strong> A &ldquo;<strong>Marketplace Customer</strong>&rdquo; is a Customer whose first booking with your salon was made through the Lyra Pet marketplace, but not a person who was already your customer before that booking. For 12 months after a Marketplace Customer&apos;s first booking, you won&apos;t ask or encourage them to book or pay outside Lyra Pet in order to avoid the service fee. If you do, we may charge you the service fee that would have applied to those bookings, and clause 10.2 applies. This clause doesn&apos;t stop a Customer from contacting you on their own initiative.</p>
      <p>6.4 <strong>Insurance and indemnity.</strong> You will hold and maintain public liability insurance of at least $10 million per claim, and insurance covering animals in your care, custody and control, and give us evidence of it on request. You indemnify us against claims by third parties (including Customers) arising from your services, your staff, animals in your care, your listings, or your breach of the law or these terms, except to the extent the claim is caused by our breach of these terms or our negligence.</p>

      <h2>7. Messages with customers</h2>
      <p>7.1 Customers can message your salon through Lyra Pet. Your owners, managers and front desk can read every conversation with your salon; a groomer can read a conversation while they have a booking for that customer. You will tell your staff in writing (for example, in your workplace policies) that messages they send through Lyra Pet can be read by your owners and managers.</p>
      <p>7.2 Until a customer has paid for a booking through Lyra Pet, phone numbers, emails and links in messages are hidden. You won&apos;t use messages to move bookings with Marketplace Customers off the app to avoid the service fee (clause 6.3).</p>
      <p>7.3 Messages are customer personal information: use them only to provide your services, and keep them confidential.</p>

      <h2>8. Data and privacy</h2>
      <p>
        8.1 You own your business data. We process it to provide the service, in line with our <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <p>8.2 Customer personal information you receive through Lyra Pet may be used only to provide and manage that Customer&apos;s bookings and your services to them, and, with their recorded consent, for marketing. You must keep it secure, comply with the Australian Privacy Principles as if they applied to you, and not sell or disclose it except as the law requires.</p>
      <p>8.3 You must tell us promptly, and in any case within 72 hours, if you become aware of unauthorised access to, or loss of, personal information obtained through Lyra Pet. We will do the same for you.</p>
      <p>8.4 When you close your account, you keep access to your records as described in clause 10.1, and we will delete or de-identify personal information in line with our Privacy Policy and the law.</p>

      <h2>9. Liability</h2>
      <p>9.1 Nothing in these terms excludes, restricts or modifies rights you have under the Australian Consumer Law that cannot be excluded, restricted or modified.</p>
      <p>9.2 Subject to clause 9.1, and to the extent permitted by law:</p>
      <ul>
        <li>(a) where we fail to comply with a consumer guarantee that applies to our services, our liability is limited, at our option, to supplying the services again or paying the cost of having them supplied again;</li>
        <li>(b) otherwise, our total liability to you arising out of or in connection with these terms in any 12-month period is limited to the greater of the service fees you paid us in that period and $1,000; and</li>
        <li>(c) neither party is liable to the other for indirect or consequential loss.</li>
      </ul>
      <p>This clause does not limit liability for fraud, wilful misconduct, or our breach of clause 8.</p>

      <h2>10. Ending the agreement</h2>
      <p>10.1 You can close your business at any time under Settings, Close the business. Upcoming bookings made through Lyra Pet are cancelled, customers who paid are refunded in full, and we tell those customers. You remain responsible for telling customers you booked yourself. Your records stay available to your business&apos;s owners.</p>
      <p>10.2 We may suspend or remove your listing, or close your account, if you materially breach these terms (including clauses 3, 6 and 7), if we reasonably suspect fraud, an animal welfare concern or a risk to Customers, or if the law requires it. Except where urgent action is reasonably needed, we will first tell you why and give you 14 days to fix the problem. If we close your account, upcoming bookings paid through Lyra Pet are cancelled and the Customers refunded in full, as in clause 10.1.</p>

      <h2>11. Disputes between you and us</h2>
      <p>11.1 If a dispute arises under these terms, either party may give the other written notice of it, and senior representatives of both parties will try to resolve it within 20 business days.</p>
      <p>11.2 If it is not resolved, either party may refer it to mediation through the Victorian Small Business Commission, or another mediator both parties agree, before starting court proceedings, except to seek urgent interim relief.</p>
      <p>11.3 This clause doesn&apos;t limit any right you have to apply to the Victorian Civil and Administrative Tribunal (VCAT) or a court.</p>

      <h2>12. General</h2>
      <p>12.1 <strong>Governing law.</strong> These terms are governed by the laws of {governingState}, Australia, and the parties submit to the non-exclusive jurisdiction of the courts of that state and the courts that can hear appeals from them.</p>
      <p>12.2 <strong>Changes.</strong> We may change these terms or the service fee by giving you at least 30 days&apos; notice by email and in the app. A change takes effect only for bookings paid after the notice period ends. If you don&apos;t agree to a change, you may stop taking online payments or close your account before it takes effect, without any fee or penalty. We may make changes without notice only where the law requires them or they do not disadvantage you.</p>
      <p>12.3 <strong>Notices.</strong> We give notices by email to your account owner&apos;s email address and in the app. You give notices to the contact email below. A notice is given when it is sent, unless the sender receives a message that it was not delivered.</p>
      <p>12.4 <strong>Your content.</strong> You grant us a non-exclusive, royalty-free licence to display your listing content, logo and photos in Lyra Pet and to promote your listing, for as long as your listing is on Lyra Pet.</p>
      <p>12.5 <strong>Availability.</strong> We aim to keep Lyra Pet available and working, but don&apos;t promise it will be uninterrupted or error-free. This is subject to clause 9.1.</p>
      <p>12.6 <strong>Severability.</strong> If any part of these terms is void or unenforceable, it is read down to the extent needed or severed, and the rest of these terms continues to apply.</p>
      <p>12.7 <strong>Entire agreement.</strong> These terms, our Privacy Policy and Stripe&apos;s terms are the whole agreement between you and us about Lyra Pet.</p>
      <p>12.8 <strong>Assignment.</strong> You may not transfer your rights under these terms without our consent, which we won&apos;t unreasonably withhold. We may transfer them to a related entity or to a buyer of the Lyra Pet business, with notice to you.</p>

      <p>
        Questions about these terms: <Detail value={details.contactEmail} placeholder="CONTACT EMAIL" />.
      </p>
    </>
  );
}
