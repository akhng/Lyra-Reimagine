"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { requireUser } from "@lyra/platform/auth/session";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { text, type FormState } from "@/lib/form";
import { isRequestError, ownerPetSchema, requestSchema } from "./schemas";
import { processRefunds, startCheckout } from "@/features/payments/service";
import { processEmailOutbox } from "@/features/email/service";

type PortalError = Parameters<Awaited<ReturnType<typeof getTranslations<"portal.errors">>>>[0];

/** A message in the pet owner's language: schema messages and database codes are keys into `portal.errors` (ADR 0015). */
async function portalError(key: string, fallback: PortalError): Promise<string> {
  const t = await getTranslations("portal.errors");
  return t.has(key as PortalError) ? t(key as PortalError) : t(fallback);
}
async function portalFieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(await Promise.all(issues.map(async (i) => [String(i.path[0]), await portalError(i.message, "checkRequest")] as const)));
}

/** Customer portal writes. The person comes from the session; RLS and definer functions check ownership. */
function petFromForm(form: FormData) {
  return ownerPetSchema.safeParse({
    name: text(form, "name"), species: text(form, "species") || "dog", breed: text(form, "breed"), size: text(form, "size"), dateOfBirth: text(form, "dateOfBirth"),
    estimatedAge: text(form, "estimatedAge"), weightKg: text(form, "weightKg"), coatType: text(form, "coatType"), groomingPreferences: text(form, "groomingPreferences"), careNotes: text(form, "careNotes"),
  });
}

export async function saveOwnerPetAction(petId: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = petFromForm(form);
  if (!parsed.success) return { fields: await portalFieldErrors(parsed.error.issues) };
  const v = parsed.data;
  const row = { name: v.name, species: v.species, breed: v.breed, size: v.size, date_of_birth: v.dateOfBirth, estimated_age_years: v.estimatedAge, weight_kg: v.weightKg, coat_type: v.coatType, grooming_preferences: v.groomingPreferences, care_notes: v.careNotes };
  const db = await createSupabaseServerClient();
  const { data, error } = petId ? await db.from("owner_pets").update(row).eq("id", petId).select("id").single() : await db.from("owner_pets").insert({ ...row, user_id: user.id }).select("id").single();
  if (error || !data) {
    logger.warn({ code: error?.code }, "owner pet save failed");
    return { error: await portalError("saveFailed", "saveFailed") };
  }
  revalidatePath("/me");
  redirect(`/me/pets/${data.id}?saved=1`);
}

export async function setOwnerPetPhotoAction(petId: string, path: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  if (!z.uuid().safeParse(petId).success || !path.startsWith(`${user.id}/pets/${petId}/`) || path.length > 300) return { ok: false };
  const db = await createSupabaseServerClient();
  const { error } = await db.from("owner_pets").update({ photo_path: path }).eq("id", petId);
  revalidatePath("/me");
  return { ok: !error };
}

export type RequestResult = { ok: true; id: string; payUrl?: string } | { ok: false; error: string; field?: string };

export async function submitRequestAction(input: unknown): Promise<RequestResult> {
  await requireUser();
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: await portalError(parsed.error.issues[0]?.message ?? "", "checkRequest") };
  const v = parsed.data;
  const db = await createSupabaseServerClient();
  // Send every argument, null when empty: PostgREST finds the function by the argument names present.
  const { data, error } = await db.rpc("submit_booking_request", { p_slug: v.slug, p_owner_pet: v.ownerPetId, p_service_ids: v.serviceIds, p_preferred_start: v.preferredStart ?? null, p_windows: v.windows, p_notes: v.notes || null } as never);
  if (error || !data) {
    const msg = error?.message ?? "";
    if (!isRequestError(msg)) logger.warn({ code: error?.code }, "booking request failed");
    return { ok: false, error: await portalError(isRequestError(msg) ? msg : "", "sendFailed") };
  }
  const id = data as unknown as string;
  // Salons that take online payments are paid in full at booking: send the customer to Stripe Checkout.
  const { data: req } = await db.from("booking_requests").select("status").eq("id", id).single();
  if (req?.status === "draft") {
    const user = await requireUser();
    const pay = await startCheckout(id, user.email).catch(() => ({ ok: false as const, error: "" }));
    return pay.ok ? { ok: true, id, payUrl: pay.url } : { ok: true, id };
  }
  // Automatic allocation can confirm the request straight away, which queues the confirmation email.
  after(() => processEmailOutbox());
  revalidatePath("/me");
  return { ok: true, id };
}

export async function cancelRequestAction(id: string, reason: string): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  if (!z.uuid().safeParse(id).success) return { ok: false };
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("cancel_booking_request", { p_id: id, p_reason: reason.slice(0, 500) });
  if (error) return { ok: false, error: await portalError(isRequestError(error.message) ? error.message : "", "cancelFailed") };
  await processRefunds().catch(() => 0);
  revalidatePath("/me");
  return { ok: true };
}

export async function toggleFavouriteAction(slug: string): Promise<{ ok: boolean; favourite: boolean }> {
  await requireUser();
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("toggle_favourite_business", { p_slug: slug.slice(0, 60) });
  if (error) return { ok: false, favourite: false };
  revalidatePath("/me");
  return { ok: true, favourite: data === true };
}
