"use client";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Button, Card, FormField, Input, Select } from "@lyra/ui";
import { slugify } from "@lyra/platform/tenancy/slug";
import { createBusinessAction } from "@/features/business/actions";
import { AU_TIMEZONES } from "@/features/business/schemas";

/** Business registration: name, booking link, time zone and first location. Creates the tenant atomically. */
export function OnboardingForm() {
  const t = useTranslations("staff.onboarding");
  const [state, action, pending] = useActionState(createBusinessAction, undefined);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const shownSlug = slugEdited ? slug : slugify(name);
  return (
    <Card className="p-8">
      <h1 className="font-display text-2xl font-bold">{t("title")}</h1>
      <p className="mt-1 text-sm text-muted">{t("subtitle")}</p>
      <form action={action} className="mt-6 flex flex-col gap-5" noValidate>
        {state?.error ? (
          <p role="alert" className="rounded-[var(--radius-control)] bg-danger-tint px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <FormField id="name" label={t("name")} error={state?.fields?.name}>
          {(p) => <Input {...p} name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" required />}
        </FormField>
        <FormField id="slug" label={t("slug")} hint={t("slugHint", { slug: shownSlug || "your-business" })} error={state?.fields?.slug}>
          {(p) => (
            <Input
              {...p}
              name="slug"
              value={shownSlug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value.toLowerCase());
              }}
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          )}
        </FormField>
        <FormField id="timezone" label={t("timezone")} error={state?.fields?.timezone}>
          {(p) => (
            <Select {...p} name="timezone" defaultValue="Australia/Melbourne">
              {AU_TIMEZONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField id="locationName" label={t("location")} hint={t("locationHint")} error={state?.fields?.locationName}>
          {(p) => <Input {...p} name="locationName" placeholder={t("locationPlaceholder")} />}
        </FormField>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("creating") : t("create")}
        </Button>
      </form>
    </Card>
  );
}
