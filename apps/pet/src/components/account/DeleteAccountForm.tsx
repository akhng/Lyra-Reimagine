"use client";
import { useActionState } from "react";
import { Button, FormField, Input } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { deleteAccountAction } from "@/features/account/actions";

/** The final step: type your email, then delete. Deliberately plain and unhurried. */
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField id="confirm-email" label="Type your email address to confirm" hint="This can't be undone." error={state?.fields?.confirmEmail}>
        {(p) => <Input {...p} name="confirmEmail" type="email" autoComplete="off" spellCheck={false} required />}
      </FormField>
      <div aria-live="polite">
        <FormStatus state={state} />
      </div>
      <Button type="submit" variant="danger" disabled={pending} className="w-fit">
        {pending ? "Deleting…" : "Delete my account"}
      </Button>
    </form>
  );
}
