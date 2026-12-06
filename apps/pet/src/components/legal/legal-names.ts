/**
 * Names of the legal documents, and the sign-up consent wording. These stay
 * in English in every language (product owner's decision, ADR 0015): the
 * documents themselves are English, so references to them match exactly.
 * Rendered with lang="en-AU" so screen readers pronounce them correctly.
 */
export const LEGAL_LANG = "en-AU";
export const LEGAL_NAMES = {
  privacy: "Privacy Policy",
  customerTerms: "Customer terms",
  businessTerms: "Business terms",
} as const;
