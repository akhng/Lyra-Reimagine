"use server";
import { tx, fieldText } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { fromLocal, hhmmToMinutes } from "@/features/scheduling/time";
import { processEmailOutbox } from "@/features/email/service";
import { text, type FormState } from "@/lib/form";

/** Front-desk decisions on booking requests and the marketplace listing (checked again in the database). */
const REVIEW_ERRORS: Record<string, string> = {
  no_longer_available: "someoneHasAlreadyDealt",
  outside_hours: "timeOutsideGroomersHours",
  slot_unavailable: "groomerAlreadyHasAppointment",
  outside_window: "chooseTimeFuture",
  invalid_groomer: "chooseGroomerFromTeam",
  not_found: "requestIsntAvailable",
};

const reviewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm"), groomerId: z.uuid("chooseGroomer"), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "chooseDate"), time: z.string().regex(/^\d{2}:\d{2}$/, "chooseTime") }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().max(500) }),
]);

export async function reviewRequestAction(slug: string, requestId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "appointments.manage") || !z.uuid().safeParse(requestId).success) return { error: await tx("onlyFrontDeskConfirm") };
  const parsed = reviewSchema.safeParse({ action: text(form, "action"), groomerId: text(form, "groomerId"), date: text(form, "date"), time: text(form, "time"), reason: text(form, "reason") });
  if (!parsed.success) return { fields: await fieldText(parsed.error.issues) };
  const v = parsed.data;
  const db = await createSupabaseServerClient();
  const startsAt = v.action === "confirm" ? new Date(fromLocal(v.date, hhmmToMinutes(v.time), ctx.business.timezone)).toISOString() : null;
  const { error } = await db.rpc("review_booking_request", { p_id: requestId, p_action: v.action, p_groomer: v.action === "confirm" ? v.groomerId : null, p_starts_at: startsAt, p_reason: v.action === "reject" ? v.reason : null } as never);
  if (error) {
    if (!REVIEW_ERRORS[error.message]) logger.warn({ businessId: ctx.business.id, code: error.code }, "request review failed");
    return { error: await tx(REVIEW_ERRORS[error.message]) };
  }
  // The decline or confirmation email was queued in the same transaction; send it once the response is on its way.
  after(() => processEmailOutbox());
  revalidatePath(`/b/${slug}/requests`);
  revalidatePath(`/b/${slug}`);
  return { ok: true };
}

const listingSchema = z.object({
  listed: z.boolean(),
  acceptingRequests: z.boolean(),
  headline: z.string().trim().max(120).transform((v) => (v === "" ? null : v)),
  about: z.string().trim().max(1500).transform((v) => (v === "" ? null : v)),
  suburb: z.string().trim().max(80).transform((v) => (v === "" ? null : v)),
  mascot: z.enum(["coco", "mochi", "biscuit", "luna"]),
});

export async function saveListingAction(slug: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "business.edit")) return { error: await tx("listingManagersOnly") };
  const parsed = listingSchema.safeParse({ listed: form.get("listed") === "on", acceptingRequests: form.get("acceptingRequests") === "on", headline: text(form, "headline"), about: text(form, "about"), suburb: text(form, "suburb"), mascot: text(form, "mascot") || "coco" });
  if (!parsed.success) return { fields: await fieldText(parsed.error.issues) };
  const v = parsed.data;
  const db = await createSupabaseServerClient();
  // Listed salons need a postcode so pet owners can see how far away they are (ADR 0016).
  if (v.listed) {
    const { count } = await db.from("locations").select("id", { count: "exact", head: true }).eq("business_id", ctx.business.id).is("archived_at", null).not("postcode", "is", null);
    if (!count) return { error: await tx("listingNeedsPostcode") };
  }
  const { error } = await db.from("marketplace_profiles").upsert({ business_id: ctx.business.id, listed: v.listed, accepting_requests: v.acceptingRequests, headline: v.headline, about: v.about, suburb: v.suburb, mascot: v.mascot, updated_at: new Date().toISOString() });
  if (error) {
    logger.warn({ businessId: ctx.business.id, code: error.code }, "listing save failed");
    return { error: await tx("weCouldntSaveListing") };
  }
  revalidatePath(`/b/${slug}/settings/listing`);
  return { ok: true };
}
