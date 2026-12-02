import type { Metadata } from "next";
import { BusinessTerms } from "@/components/legal/BusinessTerms";
import { Detail, LegalDocument } from "@/components/legal/LegalDocument";
import { GOVERNING_STATE, isLegalDraft, LEGAL_LAST_UPDATED, legalDetails } from "@/features/legal/details";

export const metadata: Metadata = { title: "Business terms", description: "Terms for grooming businesses that use Lyra Pet." };

export default function BusinessTermsPage() {
  const details = legalDetails();
  return (
    <LegalDocument
      title="Business terms"
      lastUpdated={LEGAL_LAST_UPDATED}
      draft={isLegalDraft(details)}
      intro={
        <p>
          These terms are between <Detail value={details.name} placeholder="PLATFORM LEGAL NAME" /> (ABN <Detail value={details.abn} placeholder="ABN" />) (&ldquo;Lyra Pet&rdquo;, &ldquo;we&rdquo;) and the business that creates a Lyra Pet account (&ldquo;you&rdquo;, the &ldquo;Salon&rdquo;).
        </p>
      }
    >
      <BusinessTerms details={details} governingState={GOVERNING_STATE} />
    </LegalDocument>
  );
}
