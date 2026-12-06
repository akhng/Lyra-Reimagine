import { z } from "zod";

/** Customer portal (ADR 0003): what pet owners enter and what we read back. */
export const SPECIES = ["dog", "cat", "other"] as const;
export const SIZES = ["toy", "small", "medium", "large", "giant"] as const;
export const PARTS = ["morning", "afternoon", "any"] as const;
// Validation messages below are keys into `portal.errors` (ADR 0015); the action translates them.

const optionalText = (max: number) => z.string().trim().max(max).transform((v) => (v === "" ? null : v));
const optionalNumber = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < min || n > max) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return n;
    });

export const ownerPetSchema = z.object({
  name: z.string().trim().min(1, "petName").max(60),
  species: z.enum(SPECIES),
  breed: optionalText(80),
  size: z.enum(SIZES).or(z.literal("")).transform((v) => (v === "" ? null : v)),
  dateOfBirth: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= new Date().toISOString().slice(0, 10)), "pastDate")
    .transform((v) => (v === "" ? null : v)),
  estimatedAge: optionalNumber(0, 40, "ageFormat"),
  weightKg: optionalNumber(0, 150, "weightFormat"),
  coatType: optionalText(80),
  groomingPreferences: optionalText(1000),
  careNotes: optionalText(1000),
});
export type OwnerPetInput = z.infer<typeof ownerPetSchema>;

const windowSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), part: z.enum(PARTS) });
export const requestSchema = z
  .object({
    slug: z.string().trim().min(2).max(60),
    ownerPetId: z.uuid(),
    serviceIds: z.array(z.uuid()).min(1, "chooseService").max(6),
    preferredStart: z.iso.datetime({ offset: true }).nullable(),
    windows: z.array(windowSchema).max(3),
    notes: z.string().trim().max(1000),
  })
  .refine((v) => v.preferredStart !== null || v.windows.length > 0, { message: "chooseTime", path: ["preferredStart"] });
export type RequestInput = z.infer<typeof requestSchema>;

/** Database error codes from the request functions that pet owners should see explained (keys into `portal.errors`). */
export const REQUEST_ERRORS = ["not_found", "not_accepting", "invalid_pet", "invalid_services", "invalid_time", "rate_limited", "email_unverified", "too_late"] as const;
export type RequestError = (typeof REQUEST_ERRORS)[number];
export const isRequestError = (code: string): code is RequestError => (REQUEST_ERRORS as readonly string[]).includes(code);

/** Badge colour for each request status (ADR 0003); the words are translated messages (`portal.status`). */
export const STATUS_TEXT: Record<string, { tone: "neutral" | "primary" | "success" | "warning" | "danger" | "coral" | "sky" | "butter" }> = {
  draft: { tone: "warning" },
  submitted: { tone: "sky" },
  awaiting_review: { tone: "butter" },
  open: { tone: "butter" },
  accepted: { tone: "primary" },
  confirmed: { tone: "success" },
  in_progress: { tone: "primary" },
  completed: { tone: "success" },
  cancelled: { tone: "neutral" },
  rejected: { tone: "danger" },
  expired: { tone: "neutral" },
};

export const ACTIVE_REQUEST = ["submitted", "awaiting_review", "open", "accepted"];

/** A pet's age from a birth date (or the estimate): months under a year, else years. Wording comes from `pets.age`. */
export type PetAge = { kind: "months" | "years" | "about"; count: number };
export function petAge(dob: string | null, estimate: number | null, today = new Date()): PetAge | null {
  if (dob) {
    const d = new Date(`${dob}T00:00:00Z`);
    let years = today.getUTCFullYear() - d.getUTCFullYear();
    const months = today.getUTCMonth() - d.getUTCMonth() + (today.getUTCDate() < d.getUTCDate() ? -1 : 0);
    if (months < 0) years -= 1;
    if (years <= 0) {
      const m = (today.getUTCFullYear() - d.getUTCFullYear()) * 12 + months;
      return { kind: "months", count: Math.max(0, m + (m < 0 ? 12 : 0)) };
    }
    return { kind: "years", count: years };
  }
  return estimate !== null ? { kind: "about", count: estimate } : null;
}
