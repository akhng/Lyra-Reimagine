"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@lyra/ui";
import { CheckField, FormStatus, TextField } from "@/components/FormBits";
import { saveLoyaltyAction } from "@/features/loyalty/actions";
import type { LoyaltySettings } from "@/features/loyalty/queries";

/** Loyalty rules: points per completed appointment and per dollar, pet birthday points, and the on/off switches. */
export function LoyaltyForm({ slug, settings, canEdit }: { slug: string; settings: LoyaltySettings; canEdit: boolean }) {
  const t = useTranslations("loyal.form");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(saveLoyaltyAction.bind(null, slug), undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormStatus state={state} saved={t("saved")} />
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <CheckField name="enabled" label={t("enabled")} defaultChecked={settings.enabled} hint={t("enabledHint")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField name="perAppointment" label={t("perAppointment")} inputMode="numeric" state={state} defaultValue={settings.perAppointment} />
          <TextField name="perDollar" label={t("perDollar")} inputMode="decimal" state={state} defaultValue={settings.perDollar} />
          <TextField name="birthday" label={t("birthday")} inputMode="numeric" state={state} defaultValue={settings.birthday} hint={t("birthdayHint")} />
        </div>
        <CheckField name="achievements" label={t("achievements")} defaultChecked={settings.achievements} hint={t("achievementsHint")} />
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? common("saving") : t("save")}
        </Button>
      </fieldset>
    </form>
  );
}
