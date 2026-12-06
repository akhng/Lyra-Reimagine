import { getTranslations } from "next-intl/server";
import { Card } from "@lyra/ui";
import { PageHeader } from "@/components/PageHeader";
import { OwnerPetForm } from "@/components/portal/OwnerPetForm";

import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("addPet");

export default async function NewPet() {
  const [t, titles] = await Promise.all([getTranslations("pets"), getTranslations("titles")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={titles("addPet")} description={t("profile.newDescription")} back={{ href: "/me", label: t("profile.back") }} />
      <Card>
        <OwnerPetForm />
      </Card>
    </div>
  );
}
