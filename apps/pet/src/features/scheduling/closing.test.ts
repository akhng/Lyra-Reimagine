import { describe, expect, it } from "vitest";
import { closingOptions, needsClosing } from "./closing";

const now = Date.parse("2026-12-03T05:00:00Z");
const at = (iso: string, status: Parameters<typeof needsClosing>[0]["status"]) => ({ status, serviceEndsAt: iso });

describe("appointments to close", () => {
  it("flags open appointments whose grooming time has ended", () => {
    for (const s of ["booked", "confirmed", "checked_in", "in_progress"] as const) expect(needsClosing(at("2026-12-03T04:00:00Z", s), now)).toBe(true);
    expect(needsClosing(at("2026-12-03T05:00:00Z", "booked"), now)).toBe(true);
  });

  it("ignores appointments still to come or already closed", () => {
    expect(needsClosing(at("2026-12-03T06:00:00Z", "confirmed"), now)).toBe(false);
    for (const s of ["completed", "no_show", "cancelled"] as const) expect(needsClosing(at("2026-12-01T04:00:00Z", s), now)).toBe(false);
  });

  it("offers no-show only when the pet never checked in", () => {
    expect(closingOptions("booked")).toEqual(["completed", "no_show"]);
    expect(closingOptions("confirmed")).toEqual(["completed", "no_show"]);
    expect(closingOptions("checked_in")).toEqual(["completed"]);
    expect(closingOptions("in_progress")).toEqual(["completed"]);
  });
});
