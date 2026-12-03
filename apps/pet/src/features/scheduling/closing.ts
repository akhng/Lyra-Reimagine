import type { AppointmentStatus } from "./schemas";

/**
 * Appointments whose grooming time has passed but that nobody closed (marked completed or
 * no-show). Revenue, loyalty points, achievements and visit counts only count completed
 * appointments, so these are surfaced on the dashboard, calendar and appointment page.
 */
const OPEN: readonly AppointmentStatus[] = ["booked", "confirmed", "checked_in", "in_progress"];

/** How far back the dashboard looks for appointments to close. */
export const CLOSE_LOOKBACK_DAYS = 30;

export function needsClosing(a: { status: AppointmentStatus; serviceEndsAt: string }, nowMs: number): boolean {
  return OPEN.includes(a.status) && Date.parse(a.serviceEndsAt) <= nowMs;
}

/** The statuses offered to close a finished appointment: checked-in pets came, so no no-show. */
export function closingOptions(status: AppointmentStatus): AppointmentStatus[] {
  return status === "booked" || status === "confirmed" ? ["completed", "no_show"] : ["completed"];
}
