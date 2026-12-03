import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { PrivacyPolicy } from "@/components/legal/PrivacyPolicy";
import { isLegalDraft, LEGAL_LAST_UPDATED, legalDetails } from "@/features/legal/details";

export const metadata: Metadata = { title: "Privacy Policy", description: "How Lyra Pet collects, uses and protects personal information." };

export default function PrivacyPage() {
  const details = legalDetails();
  return (
    <LegalDocument title="Privacy Policy" lastUpdated={LEGAL_LAST_UPDATED} draft={isLegalDraft(details)} intro={<p>This policy explains what personal information Lyra Pet collects, why, who we share it with, and how you can access or delete it.</p>}>
      <PrivacyPolicy details={details} />
    </LegalDocument>
  );
}
