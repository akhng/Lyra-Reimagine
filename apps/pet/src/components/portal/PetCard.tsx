import { CalendarClock, Scissors } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { PetAvatar } from "@/components/PetAvatar";
import type { MyAppointment, OwnerPet } from "@/features/portal/queries";
import { petAge } from "@/features/portal/schemas";
import { DATE_TIME, DAY } from "@/i18n/dates";
import { ageText, breedText } from "./pet-text";

const TINTS = ["bg-primary-tint", "bg-mint-tint", "bg-coral-tint", "bg-sky-tint", "bg-butter-tint"];

/** An illustrated pet profile card: photo first, then the essentials and what's next. */
export function PetCard({ pet, index, next, last, streak, badges }: { pet: OwnerPet; index: number; next: MyAppointment | null; last: MyAppointment | null; streak?: number; badges?: number }) {
  const t = useTranslations("portal.petCard");
  const pets = useTranslations("pets");
  const format = useFormatter();
  const age = ageText(pets, petAge(pet.dateOfBirth, pet.estimatedAge));
  return (
    <article className={`lift relative flex h-full flex-col gap-3 overflow-hidden rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] ${TINTS[index % TINTS.length]}`}>
      <div className="flex items-center gap-4">
        <PetAvatar url={pet.photoUrl} species={pet.species} name={pet.name} size="lg" alt={pet.photoUrl ? pets("photoOf", { name: pet.name }) : ""} />
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-tight font-bold text-ink">
            <Link href={`/me/pets/${pet.id}`} className="after:absolute after:inset-0 after:content-[''] hover:underline">
              {pet.name}
            </Link>
          </h3>
          <p className="text-sm font-semibold text-ink/80">{[breedText(pets, pet.breed, pet.species), age].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <dl className="grid gap-1.5 text-sm">
        <div className="flex items-center gap-2 rounded-2xl bg-surface/80 px-3 py-2">
          <CalendarClock className="size-4 shrink-0 text-ink" aria-hidden />
          <dt className="sr-only">{t("nextAppointment")}</dt>
          <dd className="text-ink">{next ? `${format.dateTime(new Date(next.startsAt), { ...DATE_TIME, timeZone: next.timezone })} · ${next.businessName}` : t("noAppointment")}</dd>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-surface/80 px-3 py-2">
          <Scissors className="size-4 shrink-0 text-ink" aria-hidden />
          <dt className="sr-only">{t("lastGroom")}</dt>
          <dd className="text-ink">{last ? t("lastGroomed", { date: format.dateTime(new Date(last.startsAt), { ...DAY, timeZone: last.timezone }) }) : t("noGrooms")}</dd>
        </div>
      </dl>
      {streak || badges ? (
        <p className="flex flex-wrap gap-1.5">
          {streak && streak > 1 ? <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-ink">{t("streak", { count: streak })}</span> : null}
          {badges ? <span className="rounded-full bg-butter px-2.5 py-0.5 text-xs font-bold text-ink">{t("badges", { count: badges })}</span> : null}
        </p>
      ) : null}
      {pet.groomingPreferences || pet.careNotes ? (
        <p className="line-clamp-2 text-sm text-ink/80">{[pet.groomingPreferences, pet.careNotes].filter(Boolean).join(" · ")}</p>
      ) : null}
    </article>
  );
}
