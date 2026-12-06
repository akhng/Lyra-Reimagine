import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonVariants, Card } from "@lyra/ui";
import { requireUser } from "@lyra/platform/auth/session";
import { PageHeader } from "@/components/PageHeader";
import { PetAvatar } from "@/components/PetAvatar";
import { OwnerPetForm } from "@/components/portal/OwnerPetForm";
import { OwnerPetPhoto } from "@/components/portal/OwnerPetPhoto";
import { myOwnerPets } from "@/features/portal/queries";
import { ageText } from "@/components/portal/pet-text";
import { petAge } from "@/features/portal/schemas";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("pet");

export default async function PetProfile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, requireUser()]);
  const pet = (await myOwnerPets()).find((p) => p.id === id);
  if (!pet) notFound();
  const [t, home] = await Promise.all([getTranslations("pets"), getTranslations("portal.bookings")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={pet.name} description={[pet.breed, ageText(t, petAge(pet.dateOfBirth, pet.estimatedAge))].filter(Boolean).join(" · ") || undefined} back={{ href: "/me", label: t("profile.back") }} actions={<Link href={`/me/book?pet=${pet.id}`} className={buttonVariants()}>{home("bookAGroom")}</Link>} />
      {sp.saved ? (
        <p role="status" className="rounded-full bg-mint-tint px-4 py-2 text-sm font-semibold text-success">
          {t("profile.saved")}
        </p>
      ) : null}
      <Card className="flex flex-wrap items-center gap-5">
        <PetAvatar url={pet.photoUrl} species={pet.species} name={pet.name} size="lg" alt={pet.photoUrl ? t("photoOf", { name: pet.name }) : ""} />
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted">{t("photo.hint", { name: pet.name })}</p>
          <OwnerPetPhoto userId={user.id} petId={pet.id} />
        </div>
      </Card>
      <Card>
        <OwnerPetForm pet={pet} />
      </Card>
    </div>
  );
}
