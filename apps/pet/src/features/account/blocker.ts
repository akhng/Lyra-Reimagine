import "server-only";
import { getFormatter, getTranslations } from "next-intl/server";
import type { DeletionSummary } from "./schemas";

/** Why the account can't be deleted yet, in the person's language, or null. A salon must keep an owner (ADR 0009). */
export async function deletionBlocker(summary: DeletionSummary): Promise<string | null> {
  if (summary.soleOwnerOf.length === 0) return null;
  const [t, format] = await Promise.all([getTranslations("account"), getFormatter()]);
  return t("soleOwner", { names: format.list(summary.soleOwnerOf, { type: "conjunction" }) });
}
