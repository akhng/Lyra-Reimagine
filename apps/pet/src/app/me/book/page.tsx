import { Check, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonVariants, cn, EmptyState } from "@lyra/ui";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { PetAvatar } from "@/components/PetAvatar";
import { BookingWizard } from "@/components/portal/BookingWizard";
import { listing, listingPaysOnline, listings, myFavourites, myOwnerPets } from "@/features/portal/queries";
import { formatAud } from "@/features/services/pricing";
import { getSessionUser } from "@lyra/platform/auth/session";
import { GuestBook } from "@/components/guest/GuestPages";

import { breedText } from "@/components/portal/pet-text";
import { DistanceCredit, DistanceTag, FarWarning, NearbyBar } from "@/components/region/NearbyBar";
import { myPlace } from "@/features/region/cookie";
import { FAR_KM, isFar, nearestFirst, roundKm } from "@/features/region/distance";
import { kmFrom, nearestLocationKm } from "@/features/region/near";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("bookAGroom");

/**
 * The booking request journey (ADR 0003). Steps 1–2 (pet, salon) are links,
 * so they work without JavaScript and keep their place in the address; steps
 * 3–7 run in the wizard.
 */
export default async function Book({ searchParams }: { searchParams: Promise<{ pet?: string; salon?: string; far?: string }> }) {
  if (!(await getSessionUser())) return <GuestBook />;
  const sp = await searchParams;
  const [pets, salons, favourites, t, salonsT, petsT, titles, common] = await Promise.all([myOwnerPets(), listings(), myFavourites(), getTranslations("book"), getTranslations("salons"), getTranslations("pets"), getTranslations("titles"), getTranslations("common")]);
  const [place, near] = await Promise.all([myPlace(), getTranslations("near")]);
  const pet = pets.find((p) => p.id === sp.pet) ?? (pets.length === 1 ? pets[0] : undefined);
  const chosen = sp.salon ? await listing(sp.salon) : null;
  const q = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ pet: pet?.id, salon: chosen?.slug, ...over }).filter((e): e is [string, string] => !!e[1]));
    return `/me/book?${p.toString()}`;
  };
  // A salon can only take a request if it's accepting and has at least one service bookable online.
  const bookable = salons.filter((s) => s.accepting && s.services > 0);
  const byFavourite = [...bookable].sort((a, b) => Number(favourites.has(b.slug)) - Number(favourites.has(a.slug))).map((s) => ({ ...s, km: kmFrom(place, s) }));
  // Nearest first once we know where the pet owner is (ADR 0016).
  const ordered = place ? nearestFirst(byFavourite) : byFavourite;
  const chosenKm = chosen ? nearestLocationKm(place, chosen.locations) : null;
  // A far salon is confirmed once (the "far=1" in the address) before the wizard.
  const confirmFar = !!chosen && !!place && chosenKm !== null && isFar(chosenKm) && sp.far !== "1";
  const steps = [
    { n: 1, label: t("stepPet"), done: !!pet, value: pet?.name, href: q({ pet: undefined }) },
    { n: 2, label: t("stepSalon"), done: !!chosen, value: chosen?.name, href: q({ salon: undefined }) },
  ];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={titles("bookAGroom")} description={t("description")} back={{ href: "/me", label: common("home") }} />
      <ol className="flex flex-wrap gap-2" aria-label={t("choices")}>
        {steps.map((s) => (
          <li key={s.n}>
            {s.done ? (
              <Link href={s.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-mint-tint px-4 text-sm font-bold text-success hover:underline">
                <Check className="size-4" aria-hidden /> {t("chosen", { label: s.label, value: s.value ?? "" })} <span className="sr-only">{t("change")}</span>
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-sm font-bold text-muted">
                {s.n} {s.label}
              </span>
            )}
          </li>
        ))}
      </ol>

      {!pets.length ? (
        <EmptyState art={<Mascot name="coco" mood="curious" className="w-28" />} title={t("addPetFirstTitle")} description={t("addPetFirstBody")} action={<Link href="/me/pets/new" className={buttonVariants()}>{titles("addPet")}</Link>} />
      ) : !pet ? (
        <section aria-labelledby="choose-pet" className="flex flex-col gap-3">
          <h2 id="choose-pet" className="font-display text-xl font-semibold text-ink">{t("whoTitle")}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {pets.map((p) => (
              <li key={p.id}>
                <Link href={q({ pet: p.id })} className="lift flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]">
                  <PetAvatar url={p.photoUrl} species={p.species} name={p.name} />
                  <span>
                    <span className="block font-display text-lg font-semibold text-ink">{p.name}</span>
                    <span className="block text-sm text-muted">{breedText(petsT, p.breed, p.species)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : !chosen ? (
        <section aria-labelledby="choose-salon" className="flex flex-col gap-3">
          <h2 id="choose-salon" className="font-display text-xl font-semibold text-ink">{t("salonTitle")}</h2>
          <NearbyBar place={place} />
          {bookable.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {ordered.map((s) => (
                <li key={s.slug}>
                  <Link href={q({ salon: s.slug })} className={cn("lift relative flex h-full flex-col gap-1 overflow-hidden rounded-[var(--radius-card)] bg-surface p-4 pr-20 shadow-[var(--shadow-card)]")}>
                    <span className="font-display text-lg font-semibold text-ink">{s.name}</span>
                    {s.suburb ? (
                      <span className="inline-flex items-center gap-1 text-sm text-muted">
                        <MapPin className="size-4" aria-hidden /> {[s.suburb, s.state].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                    <DistanceTag km={s.km} />
                    <span className="text-sm font-semibold text-ink">{s.fromCents !== null ? salonsT("fromCap", { price: formatAud(s.fromCents) }) : salonsT("services", { count: s.services })}{favourites.has(s.slug) ? t("favourite") : ""}</span>
                    <Mascot name={s.mascot} pose="peek" className="absolute -right-2 -bottom-3 w-16" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState art={<Mascot name="luna" mood="curious" className="w-28" />} title={t("noSalonsTitle")} description={t("noSalonsBody")} />
          )}
          {place && ordered.length ? <DistanceCredit /> : null}
        </section>
      ) : confirmFar && place && chosenKm !== null ? (
        <FarWarning title={near("confirmTitle", { km: roundKm(chosenKm) })} body={near("confirmBody", { salon: chosen.name, km: roundKm(chosenKm), suburb: place.suburb, limit: FAR_KM })}>
          <div className="mt-1 flex flex-wrap gap-2">
            <Link href={q({ far: "1" })} className={buttonVariants()}>
              {near("confirmYes", { salon: chosen.name })}
            </Link>
            <Link href={q({ salon: undefined })} className={buttonVariants({ variant: "secondary" })}>
              {near("confirmNo")}
            </Link>
          </div>
        </FarWarning>
      ) : !chosen.accepting || !chosen.services.length ? (
        <EmptyState art={<Mascot name="luna" mood="sleepy" className="w-28" />} title={t("notTakingTitle", { name: chosen.name })} description={chosen.accepting ? t("noServices") : t("tryLater")} action={<Link href={q({ salon: undefined })} className={buttonVariants({ variant: "secondary" })}>{t("chooseAnother")}</Link>} />
      ) : (
        <>
          {place && chosenKm !== null && isFar(chosenKm) ? <p className="rounded-full bg-danger-tint px-4 py-2 text-sm font-semibold text-ink">{near("farNote", { salon: chosen.name, km: roundKm(chosenKm) })}</p> : null}
          <BookingWizard key={`${pet.id}-${chosen.slug}`} pet={pet} listing={chosen} payOnline={await listingPaysOnline(chosen.slug)} />
        </>
      )}
    </div>
  );
}
