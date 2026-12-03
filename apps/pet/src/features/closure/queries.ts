import "server-only";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { closureSummarySchema, type ClosureSummary } from "./schemas";

/** What closing would do. The database answers for owners only. */
export async function closureSummary(businessId: string): Promise<ClosureSummary> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("business_closure_summary", { p_business: businessId });
  if (error) throw new Error("closure summary failed");
  return closureSummarySchema.parse(data);
}
