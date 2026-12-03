import type { Metadata } from "next";
import Link from "next/link";
import { DeletionFacts } from "@/components/account/DeletionFacts";
import { Detail, LegalDocument } from "@/components/legal/LegalDocument";
import { isLegalDraft, LEGAL_LAST_UPDATED, legalDetails } from "@/features/legal/details";

export const metadata: Metadata = { title: "Delete your account", description: "How to delete your Lyra Pet account and what happens to your information." };

/** Public instructions for deleting an account (ADR 0009); this is the URL given to Google Play and the App Store. */
export default function DeleteAccountInfo() {
  const details = legalDetails();
  return (
    <LegalDocument title="Delete your Lyra Pet account" lastUpdated={LEGAL_LAST_UPDATED} draft={isLegalDraft(details)} intro={<p>You can delete your Lyra Pet account yourself, at any time, in the app or on the web.</p>}>
      <h2>How to delete your account</h2>
      <ol>
        <li>
          <Link href="/login?next=/me/account">Sign in to Lyra Pet</Link>.
        </li>
        <li>Open <strong>Account</strong> from the top bar.</li>
        <li>Under <strong>Delete your account</strong>, type your email address and choose <strong>Delete my account</strong>.</li>
      </ol>
      <p>
        Can&apos;t sign in? Email <Detail value={details.contactEmail} placeholder="CONTACT EMAIL" /> from the address on your account and we&apos;ll delete it for you within 30 days.
      </p>

      <h2>What happens to your information</h2>
      <DeletionFacts />
      <p>Requests you could still cancel yourself are cancelled, with a full refund of anything you paid through Lyra Pet. Bookings inside a salon&apos;s cancellation window stay booked; contact the salon about them.</p>
      <p>If you&apos;re the only owner of a salon, contact us first to hand the business over or close it, because a business&apos;s records need an owner.</p>
      <p>
        More detail is in our <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </LegalDocument>
  );
}
