/**
 * Australian states and territories (ADR 0016). Lyra Pet serves Australia
 * only for now; a pet owner's place is a suburb and postcode.
 */
export const COUNTRIES = ["AU"] as const;
export const AU_STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "NT", "ACT"] as const;
export type AuState = (typeof AU_STATES)[number];

export function isAuState(value: unknown): value is AuState {
  return typeof value === "string" && (AU_STATES as readonly string[]).includes(value);
}
