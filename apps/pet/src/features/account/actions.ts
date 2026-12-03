"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireUser } from "@lyra/platform/auth/session";
import { logger } from "@lyra/platform/logger";
import { createSupabaseAdminClient } from "@lyra/platform/supabase/admin";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { processRefunds } from "@/features/payments/service";
import { text, type FormState } from "@/lib/form";
import { deletionSummary } from "./queries";
import { confirmsEmail, deletionBlocker } from "./schemas";

const OWNER_MEDIA = "owner-media";

/** Removes the person's own photos (owner-media/<user id>/pets/<pet id>/<file>). Storage RLS limits this to their folder. */
async function removeOwnPhotos(userId: string): Promise<boolean> {
  const bucket = (await createSupabaseServerClient()).storage.from(OWNER_MEDIA);
  const root = `${userId}/pets`;
  const { data: folders, error } = await bucket.list(root, { limit: 1000 });
  if (error) return false;
  const paths: string[] = [];
  for (const folder of folders ?? []) {
    const { data: files, error: listError } = await bucket.list(`${root}/${folder.name}`, { limit: 1000 });
    if (listError) return false;
    paths.push(...(files ?? []).map((f) => `${root}/${folder.name}/${f.name}`));
  }
  if (paths.length === 0) return true;
  return !(await bucket.remove(paths)).error;
}

/**
 * Deletes the signed-in person's account (ADR 0009). The database trigger on auth.users cancels
 * requests they could still cancel and suspends staff memberships; cascades remove their own data;
 * booking and payment records stay with the salons, unlinked.
 */
export async function deleteAccountAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!confirmsEmail(text(form, "confirmEmail"), user.email)) return { fields: { confirmEmail: "Type the email address you sign in with." } };

  const summary = await deletionSummary();
  const blocker = deletionBlocker(summary);
  if (blocker) return { error: blocker };

  if (!(await removeOwnPhotos(user.id))) {
    logger.warn({ userId: user.id }, "account deletion: photo removal failed");
    return { error: "We couldn't delete your photos, so your account hasn't been deleted. Please try again." };
  }

  // SERVICE ROLE (ADR 0009): deleting an auth user needs the admin API. The id is the signed-in
  // user's own, from the verified session; nothing from the form chooses whose account goes.
  const { error } = await createSupabaseAdminClient().auth.admin.deleteUser(user.id);
  if (error) {
    logger.error({ userId: user.id, status: error.status, code: error.code }, "account deletion failed");
    return { error: "We couldn't delete your account. Please try again, or contact us." };
  }
  logger.info({ userId: user.id, cancelled: summary.cancels }, "account deleted");

  // The session's user no longer exists: clear the cookies on this device only.
  await (await createSupabaseServerClient()).auth.signOut({ scope: "local" });
  // Paid requests the deletion cancelled are refunded now rather than at the next scheduled run.
  if (summary.cancels > 0) after(() => processRefunds());
  redirect("/account-deleted");
}
