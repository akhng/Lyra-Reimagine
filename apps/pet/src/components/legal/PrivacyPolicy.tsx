import Link from "next/link";
import type { LegalDetails } from "@/features/legal/details";
import { Detail } from "./LegalDocument";

/**
 * Privacy Policy (draft, Australian Privacy Principles). It describes what the product actually
 * stores and who it goes to; update it with any new data, provider or purpose.
 */
export function PrivacyPolicy({ details }: { details: LegalDetails }) {
  const contact = <Detail value={details.contactEmail} placeholder="CONTACT EMAIL" />;
  return (
    <>
      <h2>1. Who we are</h2>
      <p>
        Lyra Pet is operated by <Detail value={details.name} placeholder="PLATFORM LEGAL NAME" /> (ABN <Detail value={details.abn} placeholder="ABN" />) (&ldquo;Lyra Pet&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). We handle personal information in line with the Privacy Act 1988 (Cth) and the Australian Privacy Principles.
      </p>
      <p>
        Grooming salons that use Lyra Pet decide what they record about their own customers and use it to provide their services. For that information we store and process it on the salon&apos;s behalf, and the salon is also responsible for it. Ask the salon about their own privacy practices.
      </p>

      <h2>2. What we collect</h2>
      <h3>From pet owners</h3>
      <ul>
        <li>Your account: name, email address and password. Passwords are stored only as a secure hash.</li>
        <li>Contact details you give a salon, such as phone number, address (for mobile grooming) and how you&apos;d like to be contacted.</li>
        <li>Your pets: name, species, breed, date of birth, coat, photos, and the care information you choose to share, such as allergies, medical notes and behaviour.</li>
        <li>Your suburb, postcode and state, if you tell us where you are (by typing it or choosing &ldquo;Use my location&rdquo;), so we can show how far salons are from you. If you use your device&apos;s location, we only use it to find the nearest suburb; we don&apos;t store your exact location.</li>
        <li>Booking requests, bookings, grooming history, reviews, loyalty points and rewards.</li>
        <li>Messages you send to salons through Lyra Pet.</li>
        <li>Payment records: amount, status and refunds. Card details go directly to Stripe; we never see or store them.</li>
      </ul>
      <h3>From grooming businesses and their staff</h3>
      <ul>
        <li>Account details of owners and staff: name, email address and role. When a business invites someone to its team, we use the email address it gives us to send the invitation.</li>
        <li>Business details: business name, ABN, GST status, locations, hours, services, prices and policies.</li>
        <li>Records the business keeps in Lyra Pet: customers, pets, appointments, grooming notes, before-and-after photos, messages and staff shifts.</li>
        <li>Payment account status from Stripe, and the payments and service fees for your bookings.</li>
      </ul>
      <h3>Automatically</h3>
      <ul>
        <li>Sign-in cookies that keep you signed in. We don&apos;t use advertising or analytics cookies.</li>
        <li>Preference cookies that remember your language and the suburb you chose, so you don&apos;t have to choose again.</li>
        <li>Technical logs (such as request times and error details) to keep the service secure and working. We design these logs to leave out names, contact details, pet care notes and payment details.</li>
      </ul>

      <h2>3. How we use it</h2>
      <ul>
        <li>To run your account and the service, including booking requests, confirmations, notifications and messages.</li>
        <li>To show salons near you, nearest first, and to tell you when a salon is far from you.</li>
        <li>To send you emails about your bookings, such as confirmations and declined requests.</li>
        <li>To process payments, refunds and service fees, and to issue tax invoices.</li>
        <li>To keep Lyra Pet safe: preventing fraud and misuse, and handling reports about conversations.</li>
        <li>To meet our legal obligations, such as tax record-keeping.</li>
      </ul>
      <p>
        A salon may send you marketing messages only if you&apos;ve agreed to receive them, and every marketing message includes a way to unsubscribe. We don&apos;t sell personal information.
      </p>

      <h2>4. Who we share it with</h2>
      <ul>
        <li>
          <strong>Salons you deal with.</strong> When you send a request or message to a salon, that salon&apos;s team sees the details it needs. Groomers see your pet&apos;s care information but not your contact or payment details.
        </li>
        <li>
          <strong>Service providers</strong> who run parts of Lyra Pet for us: Supabase (database, sign-in and file storage), Vercel (website hosting), Stripe (payments) and Resend (email delivery). They may use the information only to provide their service to us.
        </li>
        <li>
          <strong>Authorities</strong> where the law requires it.
        </li>
      </ul>

      <h2>5. Storage outside Australia</h2>
      <p>Our service providers may store or process personal information outside Australia, including in the United States and other countries where they operate. We choose providers with strong security and privacy commitments and take reasonable steps so that they handle your information consistently with the Australian Privacy Principles.</p>

      <h2>6. Security</h2>
      <p>Information is encrypted in transit. Each business can see only its own records, and this is enforced in our database, not just in the app. Staff access depends on their role. No system is perfectly secure; if a data breach is likely to cause you serious harm, we will tell you and the Office of the Australian Information Commissioner (OAIC) as the law requires.</p>

      <h2>7. How long we keep it</h2>
      <p>We keep personal information while your account is active and as long as we need it for the purposes above. Payment and tax records are kept for as long as Australian law requires (generally five years). When information is no longer needed we delete or de-identify it.</p>

      <h2>8. Access, correction and deletion</h2>
      <p>
        You can see and update most of your details in Lyra Pet, and you can delete your account yourself at any time under <strong>Account</strong>. Deleting it removes your sign-in, profile, pet profiles and photos, messages, reviews and notifications straight away. Salons keep their own records of your visits, and booking and payment records are kept, no longer linked to your account, for as long as tax law requires. <Link href="/delete-account">How to delete your account</Link> explains this in full. To get a copy of your information, correct something you can&apos;t change yourself, or if you can&apos;t sign in, email {contact}. We&apos;ll respond within 30 days. For records a salon keeps about you, we may refer you to that salon.
      </p>

      <h2>9. Questions and complaints</h2>
      <p>
        Contact us at {contact}. We&apos;ll look into your concern and reply within 30 days. If you&apos;re not satisfied with our response, you can complain to the Office of the Australian Information Commissioner at <a href="https://www.oaic.gov.au" rel="noopener noreferrer">oaic.gov.au</a>.
      </p>

      <h2>10. Changes to this policy</h2>
      <p>
        We&apos;ll update this policy when our practices change and show the new date at the top. For significant changes we&apos;ll let you know in the app or by email. See also our <Link href="/terms">customer terms</Link> and <Link href="/terms/business">business terms</Link>.
      </p>
    </>
  );
}
