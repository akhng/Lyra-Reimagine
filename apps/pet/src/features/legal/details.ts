import "server-only";
import { serverEnv } from "@lyra/platform/env";

/**
 * Set to true only once an Australian lawyer has reviewed the Privacy Policy and both sets of
 * terms (see docs/legal). Until then every legal page shows a "draft" notice, so unreviewed text
 * is never presented as final.
 */
export const LEGAL_REVIEW_COMPLETE = false;

/** Shown on every legal page; change it whenever the wording changes. */
export const LEGAL_LAST_UPDATED = "2 December 2026";

/** The state whose laws govern the terms. Confirm with your lawyer. */
export const GOVERNING_STATE = "Victoria";

export type LegalDetails = { name: string | null; abn: string | null; contactEmail: string | null };

/** The platform operator's details from the environment; null where not configured yet. */
export function legalDetails(): LegalDetails {
  const env = serverEnv();
  return { name: env.PLATFORM_LEGAL_NAME ?? null, abn: env.PLATFORM_ABN ?? null, contactEmail: env.PLATFORM_CONTACT_EMAIL ?? null };
}

/** Whether the pages must show the draft notice: not yet reviewed, or details still missing. */
export function isLegalDraft(details: LegalDetails): boolean {
  return !LEGAL_REVIEW_COMPLETE || !details.name || !details.abn || !details.contactEmail;
}
