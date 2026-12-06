"use client";
import { useFormAction } from "@/lib/use-form-action";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, FormField, Select, buttonVariants } from "@lyra/ui";
import { savePetAction } from "@/features/pets/actions";
import { PET_SIZES } from "@/features/services/pricing";
import { AreaField, FormStatus, Section, TextField } from "../FormBits";

/** Existing values keyed by form field name (camelCase). */
export type PetValues = Partial<Record<string, string | number | null>>;

export function PetForm({ slug, petId, customerId, values = {}, cancelHref }: { slug: string; petId: string | null; customerId: string | null; values?: PetValues; cancelHref: string }) {
  const t = useTranslations("spet");
  const common = useTranslations("common");
  const [state, action, pending] = useFormAction(savePetAction.bind(null, slug, petId, customerId));
  const v = (k: string) => values[k] ?? null;
  const field = (name: string, label: string, extra: Record<string, unknown> = {}) => <TextField name={name} label={label} state={state} defaultValue={v(name)} autoComplete="off" {...extra} />;
  const area = (name: string, label: string, hint?: string) => <AreaField name={name} label={label} state={state} defaultValue={v(name)} hint={hint} rows={2} />;
  return (
    <form onSubmit={action} className="flex flex-col gap-5" noValidate>
      <Section title={t("form.about")}>
        {field("name", t("form.name"), { required: true })}
        <FormField id="f-species" label={t("form.species")} error={state?.fields?.species}>
          {(p) => (
            <Select {...p} name="species" defaultValue={String(v("species") ?? "dog")}>
              <option value="dog">{t("species.dog")}</option>
              <option value="cat">{t("species.cat")}</option>
              <option value="other">{t("species.other")}</option>
            </Select>
          )}
        </FormField>
        {field("breed", t("form.breed"), { hint: t("form.breedHint") })}
        <FormField id="f-size" label={t("form.size")} error={state?.fields?.size} hint={t("form.sizeHint")}>
          {(p) => (
            <Select {...p} name="size" defaultValue={String(v("size") ?? "")}>
              <option value="">{t("form.notSet")}</option>
              {PET_SIZES.map((s) => (
                <option key={s} value={s}>
                  {t(`sizeShort.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        {field("dateOfBirth", t("form.dob"), { type: "date" })}
        {field("estimatedAgeYears", t("form.estimatedAge"), { inputMode: "decimal" })}
        <FormField id="f-sex" label={t("form.sex")} error={state?.fields?.sex}>
          {(p) => (
            <Select {...p} name="sex" defaultValue={String(v("sex") ?? "unknown")}>
              <option value="unknown">{t("sex.unknown")}</option>
              <option value="female">{t("sex.female")}</option>
              <option value="male">{t("sex.male")}</option>
            </Select>
          )}
        </FormField>
        {field("weightKg", t("form.weight"), { inputMode: "decimal" })}
        {field("coatType", t("form.coatType"))}
        {field("coatColour", t("form.coatColour"))}
        {field("microchip", t("form.microchip"))}
        {field("groomIntervalWeeks", t("form.interval"), { inputMode: "numeric", hint: t("form.intervalHint") })}
      </Section>
      <Section title={t("form.prefs")}>
        {field("preferredCut", t("form.cut"))}
        {field("coatLength", t("form.coatLength"))}
        {field("groomingStyle", t("form.style"))}
        {field("shampoo", t("form.shampoo"))}
        {field("finishingProducts", t("form.finishing"))}
        {field("nailPreferences", t("form.nails"))}
        {field("earCleaning", t("form.ears"))}
        {field("noiseSensitivity", t("form.noise"), { hint: t("form.noiseHint") })}
        <div className="sm:col-span-2">{area("behaviour", t("form.behaviour"))}</div>
        <div className="sm:col-span-2">{area("handlingPreferences", t("form.handling"))}</div>
      </Section>
      <Section title={t("form.care")} description={t("form.careHint")}>
        {area("allergies", t("form.allergies"))}
        {area("sensitivities", t("form.sensitivities"))}
        {area("skinCoatConcerns", t("form.skinCoat"))}
        {area("handlingPrecautions", t("form.precautions"))}
        <div className="sm:col-span-2">{area("medicalNotes", t("form.medical"), t("form.medicalHint"))}</div>
        <div className="sm:col-span-2">{field("emergencyContact", t("form.emergency"), { hint: t("form.emergencyHint") })}</div>
      </Section>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? common("saving") : petId ? t("form.save") : t("form.add")}
        </Button>
        <Link href={cancelHref} className={buttonVariants({ variant: "ghost" })}>
          {common("cancel")}
        </Link>
        <FormStatus state={state} />
      </div>
    </form>
  );
}
