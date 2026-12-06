"use client";
import { useFormAction } from "@/lib/use-form-action";
import { useTranslations } from "next-intl";
import { Button } from "@lyra/ui";
import { saveServiceAction } from "@/features/services/actions";
import { COAT_CONDITIONS, PET_SIZES } from "@/features/services/pricing";
import type { ServiceWithRules } from "@/features/services/queries";
import { AreaField, CheckField, FormStatus, TextField } from "../FormBits";

const dollars = (cents: number | undefined) => (cents === undefined ? "" : (cents / 100).toFixed(2).replace(/\.00$/, ""));

export function ServiceForm({ slug, service, idPrefix }: { slug: string; service?: ServiceWithRules; idPrefix: string }) {
  const t = useTranslations("svc.form");
  const sizes = useTranslations("spet.sizeShort");
  const coats = useTranslations("sched.form.coats");
  const common = useTranslations("common");
  const [state, action, pending] = useFormAction(saveServiceAction.bind(null, slug, service?.id ?? null), { resetOnSuccess: !service });
  const rule = (kind: string, match: string) => service?.service_price_rules.find((r) => r.kind === kind && r.match_value === match)?.price_cents;
  const breeds = (service?.service_price_rules ?? []).filter((r) => r.kind === "breed").map((r) => `${r.match_value}: ${dollars(r.price_cents)}`).join("\n");
  const p = { state, idPrefix };
  return (
    <form onSubmit={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <TextField {...p} name="name" label={t("name")} defaultValue={service?.name} required />
      <TextField {...p} name="category" label={t("category")} defaultValue={service?.category} hint={t("categoryHint")} />
      <div className="sm:col-span-2">
        <AreaField {...p} name="description" label={t("description")} defaultValue={service?.description} rows={2} />
      </div>
      <TextField {...p} name="durationMinutes" label={t("duration")} inputMode="numeric" defaultValue={service?.duration_minutes ?? 60} />
      <TextField {...p} name="bufferMinutes" label={t("buffer")} inputMode="numeric" defaultValue={service?.buffer_minutes ?? 0} />
      <TextField {...p} name="basePrice" label={t("basePrice")} inputMode="decimal" defaultValue={dollars(service?.base_price_cents)} />
      <div className="flex flex-col justify-end gap-1">
        <CheckField name="priceFrom" label={t("priceFrom")} defaultChecked={service?.price_from} />
        <CheckField name="bookableOnline" label={t("bookable")} defaultChecked={service?.bookable_online ?? true} />
        {service ? <CheckField name="active" label={t("active")} defaultChecked={service.active} /> : null}
      </div>
      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-5">
        <legend className="mb-2 text-sm font-medium">{t("bySize")}</legend>
        {PET_SIZES.map((s) => (
          <TextField key={s} {...p} name={`size_${s}`} label={sizes(s)} inputMode="decimal" defaultValue={dollars(rule("size", s))} />
        ))}
      </fieldset>
      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-4">
        <legend className="mb-2 text-sm font-medium">{t("coat")}</legend>
        {COAT_CONDITIONS.map((c) => (
          <TextField key={c} {...p} name={`coat_${c}`} label={coats(c)} inputMode="decimal" defaultValue={dollars(rule("coat_condition", c))} />
        ))}
      </fieldset>
      <div className="sm:col-span-2">
        <AreaField {...p} name="breedPrices" label={t("breed")} hint={t("breedHint")} defaultValue={breeds} rows={3} />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? common("saving") : service ? t("save") : t("add")}
        </Button>
        <FormStatus state={state} saved={t("saved")} />
      </div>
    </form>
  );
}
