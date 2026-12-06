import type { useTranslations } from "next-intl";
import type { PetAge } from "@/features/portal/schemas";

type PetsT = ReturnType<typeof useTranslations<"pets">>;

/** "3 years", "约 3 岁"… from `pets.age`. */
export const ageText = (t: PetsT, a: PetAge | null) => (a ? t(`age.${a.kind}`, { count: a.count }) : null);

/** The breed, or the species when the breed isn't known. */
export const breedText = (t: PetsT, breed: string | null, species: string) => breed ?? t(`species.${species === "cat" || species === "dog" ? species : "other"}`);
