import "server-only";
import { logger } from "@lyra/platform/logger";
import { createSupabaseAdminClient } from "@lyra/platform/supabase/admin";
import { processEmailOutbox } from "@/features/email/service";
import { processRefunds } from "@/features/payments/service";
import { runMaintenance } from "./maintenance";

/**
 * The scheduled job's real steps (ADR 0008). Service role: a scheduled job has no user, and
 * tidy_all_booking_requests is server-only. Logs counts only.
 */
export async function scheduledMaintenance(deadline: number) {
  const admin = createSupabaseAdminClient();
  const result = await runMaintenance(
    {
      async tidy() {
        const { data, error } = await admin.rpc("tidy_all_booking_requests");
        if (error) throw new Error(`tidy failed: ${error.code}`);
        return data ?? 0;
      },
      refunds: () => processRefunds(),
      emails: () => processEmailOutbox(),
    },
    deadline,
  );
  if (result.errors.length) logger.warn({ job: "maintenance", ...result }, "scheduled maintenance finished with errors");
  else logger.info({ job: "maintenance", ...result }, "scheduled maintenance finished");
  return result;
}
