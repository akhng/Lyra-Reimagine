import { handleSchedule } from "@vercel/schedules";
import { scheduledMaintenance } from "@/features/jobs/service";

/**
 * Vercel Schedules target (apps/pet/vercel.json → schedules.request-maintenance): a private
 * `schedule/v1beta` function that only Vercel's scheduler can invoke, so it has no public URL to
 * protect with a secret (ADR 0008). Expires overdue requests, sends due refunds and waiting emails.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const TIME_BOX_MS = 45_000;

export const POST = handleSchedule(async () => {
  await scheduledMaintenance(Date.now() + TIME_BOX_MS);
});
