import { z } from "zod";

/** What closing the business would do (business_closure_summary, ADR 0011). */
export const closureSummarySchema = z.object({
  requests: z.number().int().nonnegative(),
  refunds: z.number().int().nonnegative(),
  refundCents: z.number().int().nonnegative(),
  staff: z.number().int().nonnegative(),
  toClose: z.number().int().nonnegative(),
  unlinked: z.array(z.object({ startsAt: z.string(), customer: z.string(), pet: z.string(), phone: z.string().nullable(), email: z.string().nullable() })),
});
export type ClosureSummary = z.infer<typeof closureSummarySchema>;

/** The owner confirms by typing the business name; case and surrounding spaces don't matter (the database checks the same way). */
export function confirmsName(typed: string, name: string): boolean {
  const t = typed.trim().toLowerCase();
  return t.length > 0 && t === name.trim().toLowerCase();
}

export const CLOSE_ERRORS: Record<string, string> = {
  not_found: "onlyOwnerCloseBusiness",
  not_active: "businessAlreadyClosed",
  confirm_mismatch: "typeBusinessNameExactly",
};
