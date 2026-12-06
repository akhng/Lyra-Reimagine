"use server";
import { tx, fieldText } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { requireUser } from "@lyra/platform/auth/session";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { text, type FormState } from "@/lib/form";

/** Loyalty rules, rewards, redemptions and reviews. The database enforces limits, roles and "never twice". */
const num = (max: number, decimals = false) =>
  z.string().trim().transform((v, c) => {
    const n = Number(v);
    if (v === "" || !Number.isFinite(n) || n < 0 || n > max || (!decimals && !Number.isInteger(n))) {
      c.addIssue({ code: "custom", message: "numberUpTo", params: { max } });
      return z.NEVER;
    }
    return n;
  });

export async function saveLoyaltyAction(slug: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "business.edit")) return { error: await tx("loyaltyManagersOnly") };
  const parsed = z.object({ perAppointment: num(10000), perDollar: num(100, true), birthday: num(10000) }).safeParse({ perAppointment: text(form, "perAppointment"), perDollar: text(form, "perDollar"), birthday: text(form, "birthday") });
  if (!parsed.success) return { fields: await fieldText(parsed.error.issues) };
  const db = await createSupabaseServerClient();
  const { error } = await db.from("loyalty_settings").upsert({ business_id: ctx.business.id, enabled: form.get("enabled") === "on", achievements_enabled: form.get("achievements") === "on", points_per_appointment: parsed.data.perAppointment, points_per_dollar: parsed.data.perDollar, birthday_points: parsed.data.birthday, updated_at: new Date().toISOString() });
  if (error) {
    logger.warn({ businessId: ctx.business.id, code: error.code }, "loyalty save failed");
    return { error: await tx("saveFailed") };
  }
  return { ok: true };
}

export async function addRewardAction(slug: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "business.edit")) return { error: await tx("rewardsManagersOnly") };
  const parsed = z.object({ name: z.string().trim().min(1, "nameReward").max(80), description: z.string().trim().max(300), cost: num(1000000) }).safeParse({ name: text(form, "name"), description: text(form, "description"), cost: text(form, "cost") });
  if (!parsed.success) return { fields: await fieldText(parsed.error.issues) };
  if (parsed.data.cost < 1) return { fields: { cost: await tx("atLeast1Point") } };
  const db = await createSupabaseServerClient();
  const { error } = await db.from("loyalty_rewards").insert({ business_id: ctx.business.id, name: parsed.data.name, description: parsed.data.description || null, cost_points: parsed.data.cost });
  if (error) return { error: await tx("weCouldntAddReward") };
  revalidatePath(`/b/${slug}/settings/loyalty`);
  return { ok: true };
}

export async function setRewardActiveAction(slug: string, rewardId: string, active: boolean): Promise<{ ok: boolean }> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "business.edit") || !z.uuid().safeParse(rewardId).success) return { ok: false };
  const db = await createSupabaseServerClient();
  const { error } = await db.from("loyalty_rewards").update({ active }).eq("id", rewardId).eq("business_id", ctx.business.id);
  revalidatePath(`/b/${slug}/settings/loyalty`);
  return { ok: !error };
}

export async function redeemRewardAction(slug: string, customerId: string, rewardId: string): Promise<{ ok: boolean; error?: string; balance?: number }> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "appointments.manage") || !z.uuid().safeParse(customerId).success || !z.uuid().safeParse(rewardId).success) return { ok: false, error: await tx("onlyFrontDeskRedeem") };
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("redeem_reward", { p_customer: customerId, p_reward: rewardId });
  if (error) return { ok: false, error: error.message === "not_enough_points" ? await tx("notEnoughPointsReward") : await tx("weCouldntRedeem") };
  revalidatePath(`/b/${slug}/customers/${customerId}`);
  return { ok: true, balance: data as number };
}

export async function replyReviewAction(slug: string, reviewId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireBusiness(slug);
  if (!can(ctx.role, "business.edit") || !z.uuid().safeParse(reviewId).success) return { error: await tx("onlyOwnersManagersReply") };
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("reply_review", { p_review: reviewId, p_reply: text(form, "reply").slice(0, 1000) });
  if (error) return { error: await tx("weCouldntSaveReply") };
  revalidatePath(`/b/${slug}/reviews`);
  return { ok: true };
}

export async function submitReviewAction(appointmentId: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const parsed = z.object({ rating: z.coerce.number().int().min(1, "chooseRating").max(5), comment: z.string().trim().max(1000) }).safeParse({ rating: text(form, "rating") || "0", comment: text(form, "comment") });
  const t = await getTranslations("portal.errors");
  if (!parsed.success || !z.uuid().safeParse(appointmentId).success) return { fields: { rating: t("ratingRequired") } };
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("submit_review", { p_appointment: appointmentId, p_rating: parsed.data.rating, p_comment: parsed.data.comment });
  if (error) return { error: error.message === "already_reviewed" ? t("alreadyReviewed") : t("reviewFailed") };
  return { ok: true };
}
