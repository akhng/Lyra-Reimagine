"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, FormField, Select } from "@lyra/ui";
import { AreaField, CheckField, FormStatus, TextField } from "@/components/FormBits";
import { saveListingAction } from "@/features/requests/actions";

type Listing = { listed: boolean; accepting_requests: boolean; headline: string | null; about: string | null; suburb: string | null; mascot: string } | null;

/** The salon's Lyra Pet listing: shown to pet owners browsing salons, who then send booking requests. */
export function ListingForm({ slug, listing, canEdit }: { slug: string; listing: Listing; canEdit: boolean }) {
  const t = useTranslations("req.listing");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(saveListingAction.bind(null, slug), undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormStatus state={state} saved={t("saved")} />
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <CheckField name="listed" label={t("listed")} defaultChecked={listing?.listed ?? false} hint={t("listedHint")} />
        <CheckField name="acceptingRequests" label={t("accepting")} defaultChecked={listing?.accepting_requests ?? true} hint={t("acceptingHint")} />
        <TextField name="headline" label={t("headline")} state={state} defaultValue={listing?.headline} placeholder={t("headlineExample")} />
        <TextField name="suburb" label={t("suburb")} state={state} defaultValue={listing?.suburb} />
        <AreaField name="about" label={t("about")} state={state} defaultValue={listing?.about} rows={4} />
        <FormField id="f-mascot" label={t("mascot")}>
          {(p) => (
            <Select {...p} name="mascot" defaultValue={listing?.mascot ?? "coco"}>
              <option value="coco">{t("coco")}</option>
              <option value="mochi">{t("mochi")}</option>
              <option value="biscuit">{t("biscuit")}</option>
              <option value="luna">{t("luna")}</option>
            </Select>
          )}
        </FormField>
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? common("saving") : t("save")}
        </Button>
      </fieldset>
    </form>
  );
}
