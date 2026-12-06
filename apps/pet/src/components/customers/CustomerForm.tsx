"use client";
import { useFormAction } from "@/lib/use-form-action";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, FormField, Select, buttonVariants } from "@lyra/ui";
import { saveCustomerAction } from "@/features/customers/actions";
import { AreaField, CheckField, FormStatus, Section, TextField } from "../FormBits";

type Customer = { id: string; first_name: string; last_name: string | null; preferred_contact: string; preferred_groomer_id: string | null; notes: string | null; is_vip: boolean; marketing_consent: boolean };
type Contact = { email: string | null; mobile: string | null; address_line: string | null; suburb: string | null; state: string | null; postcode: string | null } | null;
const STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "NT", "ACT"];

export function CustomerForm({ slug, customer, contact, groomers }: { slug: string; customer?: Customer; contact?: Contact; groomers: Array<{ id: string; name: string }> }) {
  const t = useTranslations("cust.form");
  const method = useTranslations("cust.contactMethod");
  const common = useTranslations("common");
  const [state, action, pending] = useFormAction(saveCustomerAction.bind(null, slug, customer?.id ?? null));
  return (
    <form onSubmit={action} className="flex flex-col gap-5" noValidate>
      <Section title={t("customer")}>
        <TextField name="firstName" label={t("firstName")} state={state} defaultValue={customer?.first_name} required autoComplete="off" />
        <TextField name="lastName" label={t("lastName")} state={state} defaultValue={customer?.last_name} autoComplete="off" />
        <FormField id="f-preferredContact" label={t("preferredContact")} error={state?.fields?.preferredContact}>
          {(p) => (
            <Select {...p} name="preferredContact" defaultValue={customer?.preferred_contact ?? "sms"}>
              <option value="sms">{method("sms")}</option>
              <option value="email">{method("email")}</option>
              <option value="phone">{method("phone")}</option>
            </Select>
          )}
        </FormField>
        <FormField id="f-preferredGroomerId" label={t("preferredGroomer")} error={state?.fields?.preferredGroomerId}>
          {(p) => (
            <Select {...p} name="preferredGroomerId" defaultValue={customer?.preferred_groomer_id ?? ""}>
              <option value="">{t("noPreference")}</option>
              {groomers.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <div className="sm:col-span-2">
          <AreaField name="notes" label={t("notes")} state={state} defaultValue={customer?.notes} hint={t("notesHint")} />
        </div>
        <CheckField name="isVip" label={t("vip")} defaultChecked={customer?.is_vip} />
        <CheckField name="marketingConsent" label={t("marketing")} hint={t("marketingHint")} defaultChecked={customer?.marketing_consent} />
      </Section>
      <Section title={t("contact")} description={t("contactHint")}>
        <TextField name="mobile" label={t("mobile")} type="tel" inputMode="tel" state={state} defaultValue={contact?.mobile} autoComplete="off" />
        <TextField name="email" label={t("email")} type="email" inputMode="email" state={state} defaultValue={contact?.email} autoComplete="off" />
        <div className="sm:col-span-2">
          <TextField name="addressLine" label={t("street")} state={state} defaultValue={contact?.address_line} autoComplete="off" />
        </div>
        <TextField name="suburb" label={t("suburb")} state={state} defaultValue={contact?.suburb} autoComplete="off" />
        <div className="grid grid-cols-2 gap-4">
          <FormField id="f-state" label={t("state")} error={state?.fields?.state}>
            {(p) => (
              <Select {...p} name="state" defaultValue={contact?.state ?? ""}>
                <option value="">—</option>
                {STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            )}
          </FormField>
          <TextField name="postcode" label={t("postcode")} inputMode="numeric" state={state} defaultValue={contact?.postcode} autoComplete="off" />
        </div>
      </Section>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? common("saving") : customer ? t("save") : t("add")}
        </Button>
        <Link href={customer ? `/b/${slug}/customers/${customer.id}` : `/b/${slug}/customers`} className={buttonVariants({ variant: "ghost" })}>
          {common("cancel")}
        </Link>
        <FormStatus state={state} />
      </div>
    </form>
  );
}
