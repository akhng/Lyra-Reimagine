import "server-only";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { deletionSummarySchema, type DeletionSummary } from "./schemas";

/** What deleting the signed-in person's account would do. The database answers only about the caller. */
export async function deletionSummary(): Promise<DeletionSummary> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("account_deletion_summary");
  if (error) throw new Error("account deletion summary failed");
  return deletionSummarySchema.parse(data);
}
