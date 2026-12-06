import type { useTranslations } from "next-intl";

type AwardT = ReturnType<typeof useTranslations<"portal.rewards.award">>;

/** A pet's grooming milestone in the owner's language; null for keys that aren't pet milestones. */
export function awardText(t: AwardT, key: string, petName?: string): { title: string; body: string } | null {
  const m = /^grooms_(\d+)$/.exec(key);
  if (!m) return null;
  const count = Number(m[1]);
  const pet = petName ?? t("yourPet");
  return count === 1 ? { title: t("firstTitle"), body: t("firstBody", { pet }) } : { title: t("manyTitle", { count }), body: t("manyBody", { pet, count }) };
}
