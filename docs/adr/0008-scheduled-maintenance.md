# ADR 0008: Scheduled maintenance every 15 minutes

- Status: accepted
- Date: 2026-12-03
- Decision owner: product owner (asked for the scheduled job before launch)

## Context

Three background tasks only ran when someone used the app:
- expiring overdue requests, when salon staff opened their dashboard, Requests page or shift board;
- sending refunds to Stripe, when certain pages loaded;
- retrying customer emails, when the Requests or bookings pages loaded.

So a paid request that a salon ignored was never expired or refunded until someone from that salon logged in. That breaks the "refunded in full, automatically" promise in the customer terms. A failed confirmation email could also lapse after 24 hours without a retry.

## Decision

1. **A Vercel Schedules job every 15 minutes** (`apps/pet/vercel.json` → `schedules.request-maintenance`, UTC). It runs:
   1. `tidy_all_booking_requests()`: expire overdue requests and lapsed unpaid drafts, and return unclaimed shift-board requests to the front desk, for every business.
   2. `processRefunds()`: send the refunds that are due to Stripe.
   3. `processEmailOutbox()`: send waiting emails.

   Steps 2 and 3 take batches until one is empty, up to 10 batches each, within a 45-second time box.
2. **A private function target.** `app/api/jobs/maintenance/route.ts` has the `schedule/v1beta` trigger and is wrapped in `handleSchedule` from `@vercel/schedules` (new dependency, required by the platform). It has no public URL, so it needs no `CRON_SECRET`. `handleSchedule` rejects requests without the scheduler's headers, but it doesn't verify a signature.
3. **One expiry implementation.**
   - The logic moved into `tidy_requests_internal(business, requester)`, which no client role can call.
   - `tidy_booking_requests` keeps its behaviour: a member tidies all of the business's requests, anyone else only their own, and an anonymous caller nothing.
   - `tidy_all_booking_requests()` is service-role only.
4. **Every 15 minutes works on every Vercel plan.** Hobby's minimum interval and jitter window are both 15 minutes. On Pro the job could run more often (and with less jitter) if needed.
5. **Page loads still tidy, refund and send as before,** so nothing depends on the schedule alone.

## Consequences

- Each step was already safe to repeat and to run at the same time as others: rows are locked with SKIP LOCKED, refunds go from `refund_due` to `refunded` only once, and emails have an idempotency key. So overlapping or repeated runs (for example after a Vercel outage) do no harm.
- Logs record counts and error codes only.
- New static schedules start active in production and inactive in Preview.
- **Unverified here:** that Vercel's build output names the function `api/jobs/maintenance` (the path Life OS uses for the same setup). If the deploy fails with a schedule or function error, the build log names the expected path. After the first production deploy, check the project's **Schedules** tab for runs.
