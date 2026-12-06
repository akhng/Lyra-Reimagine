"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, FormField, Input } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { deleteAccountAction } from "@/features/account/actions";

/** The final step: type your email, then delete. Deliberately plain and unhurried. */
export function DeleteAccountForm() {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField id="confirm-email" label={t("confirmLabel")} hint={t("confirmHint")} error={state?.fields?.confirmEmail}>
        {(p) => <Input {...p} name="confirmEmail" type="email" autoComplete="off" spellCheck={false} required />}
      </FormField>
      <div aria-live="polite">
        <FormStatus state={state} />
      </div>
      <Button type="submit" variant="danger" disabled={pending} className="w-fit">
        {pending ? t("deleting") : t("deleteButton")}
      </Button>
    </form>
  );
}
