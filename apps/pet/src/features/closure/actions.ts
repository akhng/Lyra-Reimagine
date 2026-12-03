"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { processEmailOutbox } from "@/features/email/service";
import { processRefunds } from "@/features/payments/service";
import { text, type FormState } from "@/lib/form";
import { CLOSE_ERRORS, confirmsName } from "./schemas";

/**
 * Closes the business (ADR 0011). close_business does it all in one transaction: cancels and
 * refunds what's to come, tells the customers, takes the listing down and suspends the staff.
 */
export async function closeBusinessAction(slug: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { business, role } = await requireBusiness(slug);
  if (!can(role, "business.close")) return { error: CLOSE_ERRORS.not_found };
  const typed = text(form, "confirmName");
  if (!confirmsName(typed, business.name)) return { fields: { confirmName: CLOSE_ERRORS.confirm_mismatch ?? "" } };

  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("close_business", { p_business: business.id, p_confirm: typed });
  if (error) {
    if (!CLOSE_ERRORS[error.message]) logger.error({ businessId: business.id, code: error.code }, "business closure failed");
    return { error: CLOSE_ERRORS[error.message] ?? "We couldn't close the business. Please try again, or contact us." };
  }
  logger.info({ businessId: business.id, cancelled: data }, "business closed");
  // Refund and email the customers now rather than at the next scheduled run.
  after(async () => {
    await processRefunds(business.id);
    await processEmailOutbox();
  });
  redirect(`/me/records/${business.slug}?closed=1`);
}
