"use client";
import { useActionState } from "react";
import { Button, FormField, Input } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { closeBusinessAction } from "@/features/closure/actions";

/** The final step: type the business name, then close. Deliberately plain and unhurried. */
export function CloseBusinessForm({ slug, name }: { slug: string; name: string }) {
  const [state, action, pending] = useActionState(closeBusinessAction.bind(null, slug), undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField id="confirm-name" label={`Type "${name}" to confirm`} hint="This can't be undone in the app." error={state?.fields?.confirmName}>
        {(p) => <Input {...p} name="confirmName" autoComplete="off" spellCheck={false} required />}
      </FormField>
      <div aria-live="polite">
        <FormStatus state={state} />
      </div>
      <Button type="submit" variant="danger" disabled={pending} className="w-fit">
        {pending ? "Closing…" : "Close the business"}
      </Button>
    </form>
  );
}
