import type { Metadata } from "next";
import { CustomerTerms } from "@/components/legal/CustomerTerms";
import { Detail, LegalDocument } from "@/components/legal/LegalDocument";
import { GOVERNING_STATE, isLegalDraft, LEGAL_LAST_UPDATED, legalDetails } from "@/features/legal/details";

export const metadata: Metadata = { title: "Customer terms", description: "Terms for pet owners who book grooms through Lyra Pet." };

export default function CustomerTermsPage() {
  const details = legalDetails();
  return (
    <LegalDocument
      title="Customer terms"
      lastUpdated={LEGAL_LAST_UPDATED}
      draft={isLegalDraft(details)}
      intro={
        <p>
          These terms apply when you use Lyra Pet to find a grooming salon and request a booking. Lyra Pet is operated by <Detail value={details.name} placeholder="PLATFORM LEGAL NAME" /> (ABN <Detail value={details.abn} placeholder="ABN" />).
        </p>
      }
    >
      <CustomerTerms details={details} governingState={GOVERNING_STATE} />
    </LegalDocument>
  );
}
