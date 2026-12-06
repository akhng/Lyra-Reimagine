"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, FormField, Input } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { closeBusinessAction } from "@/features/closure/actions";

/** The final step: type the business name, then close. Deliberately plain and unhurried. */
export function CloseBusinessForm({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("closeBiz");
  const [state, action, pending] = useActionState(closeBusinessAction.bind(null, slug), undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField id="confirm-name" label={t("typeName", { name })} hint={t("typeHint")} error={state?.fields?.confirmName}>
        {(p) => <Input {...p} name="confirmName" autoComplete="off" spellCheck={false} required />}
      </FormField>
      <div aria-live="polite">
        <FormStatus state={state} />
      </div>
      <Button type="submit" variant="danger" disabled={pending} className="w-fit">
        {pending ? t("closing") : t("title")}
      </Button>
    </form>
  );
}
