"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, FormField, Select } from "@lyra/ui";
import { AreaField, FormStatus, TextField } from "@/components/FormBits";
import { saveOwnerPetAction } from "@/features/portal/actions";
import type { OwnerPet } from "@/features/portal/queries";
import { SIZES } from "@/features/portal/schemas";

/** Add or edit one of your pets. What you write here is shared with salons you book with. */
export function OwnerPetForm({ pet }: { pet?: OwnerPet }) {
  const t = useTranslations("pets");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(saveOwnerPetAction.bind(null, pet?.id ?? null), undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormStatus state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label={t("form.name")} state={state} defaultValue={pet?.name} required autoComplete="off" />
        <FormField id="f-species" label={t("form.species")} error={state?.fields?.species}>
          {(p) => (
            <Select {...p} name="species" defaultValue={pet?.species ?? "dog"}>
              <option value="dog">{t("form.dog")}</option>
              <option value="cat">{t("form.cat")}</option>
              <option value="other">{t("form.other")}</option>
            </Select>
          )}
        </FormField>
        <TextField name="breed" label={t("form.breed")} state={state} defaultValue={pet?.breed} autoComplete="off" />
        <FormField id="f-size" label={t("form.size")} hint={t("form.sizeHint")} error={state?.fields?.size}>
          {(p) => (
            <Select {...p} name="size" defaultValue={pet?.size ?? ""}>
              <option value="">{t("form.notSure")}</option>
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {t(`size.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <TextField name="dateOfBirth" label={t("form.dob")} type="date" state={state} defaultValue={pet?.dateOfBirth} hint={t("form.dobHint")} />
        <TextField name="estimatedAge" label={t("form.estimatedAge")} inputMode="decimal" state={state} defaultValue={pet?.estimatedAge} />
        <TextField name="weightKg" label={t("form.weight")} inputMode="decimal" state={state} defaultValue={pet?.weightKg} />
        <TextField name="coatType" label={t("form.coat")} state={state} defaultValue={pet?.coatType} placeholder={t("form.coatPlaceholder")} />
      </div>
      <AreaField name="groomingPreferences" label={t("form.preferences")} state={state} defaultValue={pet?.groomingPreferences} hint={t("form.preferencesHint")} />
      <AreaField name="careNotes" label={t("form.careNotes")} state={state} defaultValue={pet?.careNotes} hint={t("form.careNotesHint")} />
      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? common("saving") : pet ? t("form.saveChanges") : t("form.addPet")}
      </Button>
    </form>
  );
}
