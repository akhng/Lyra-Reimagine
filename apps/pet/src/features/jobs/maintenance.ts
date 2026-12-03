/**
 * Scheduled maintenance (ADR 0008), every 15 minutes:
 *   1. expire overdue requests and lapsed unpaid drafts for every salon,
 *   2. send Stripe the refunds that are due (expiring a paid request makes one due),
 *   3. send waiting customer emails.
 * Every step was already safe to repeat and to run alongside page loads, so overlapping or
 * repeated runs do no harm. Pure orchestration with the steps injected, so it's unit-tested.
 */
export type MaintenanceSteps = {
  tidy: () => Promise<number>;
  /** One batch; returns how many succeeded. */
  refunds: () => Promise<number>;
  /** One batch; returns how many were sent. */
  emails: () => Promise<number>;
};

export type MaintenanceResult = { expired: number; refunded: number; emailed: number; errors: string[] };

/** Batches per step per run; a batch that keeps failing can't hold a run until its deadline. */
export const MAX_BATCHES = 10;

async function drain(step: () => Promise<number>, deadline: number, now: () => number): Promise<number> {
  let total = 0;
  for (let i = 0; i < MAX_BATCHES && now() < deadline; i++) {
    const n = await step();
    total += n;
    if (n === 0) break;
  }
  return total;
}

/** Runs each step in order; a failing step is recorded and the next still runs. */
export async function runMaintenance(steps: MaintenanceSteps, deadline: number, now: () => number = Date.now): Promise<MaintenanceResult> {
  const result: MaintenanceResult = { expired: 0, refunded: 0, emailed: 0, errors: [] };
  try {
    result.expired = await steps.tidy();
  } catch (e) {
    result.errors.push(`tidy: ${message(e)}`);
  }
  try {
    result.refunded = await drain(steps.refunds, deadline, now);
  } catch (e) {
    result.errors.push(`refunds: ${message(e)}`);
  }
  try {
    result.emailed = await drain(steps.emails, deadline, now);
  } catch (e) {
    result.errors.push(`emails: ${message(e)}`);
  }
  return result;
}

function message(e: unknown): string {
  return (e instanceof Error ? e.message : "unknown").slice(0, 80);
}
