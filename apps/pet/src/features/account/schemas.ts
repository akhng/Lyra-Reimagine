import { z } from "zod";

/** What deleting the account would do (account_deletion_summary, ADR 0009). */
export const deletionSummarySchema = z.object({
  soleOwnerOf: z.array(z.string()),
  staffOf: z.number().int().nonnegative(),
  cancels: z.number().int().nonnegative(),
  staying: z.array(z.object({ salon: z.string(), startsAt: z.string(), timezone: z.string() })),
});
export type DeletionSummary = z.infer<typeof deletionSummarySchema>;

/** The person confirms by typing their own email address; case and surrounding spaces don't matter. */
export function confirmsEmail(typed: string, email: string): boolean {
  const t = typed.trim().toLowerCase();
  return t.length > 0 && t === email.trim().toLowerCase();
}

/** Why the account can't be deleted yet, or null. A salon must keep an owner (ADR 0009). */
export function deletionBlocker(summary: DeletionSummary): string | null {
  if (summary.soleOwnerOf.length === 0) return null;
  const names = new Intl.ListFormat("en-AU", { type: "conjunction" }).format(summary.soleOwnerOf);
  return `You're the only owner of ${names}. Close it under Settings → Close the business, or contact us to hand it over, then you can delete your account.`;
}
