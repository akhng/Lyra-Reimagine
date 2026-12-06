"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { acceptInvitationAction } from "@/features/team/actions";

export function AcceptInvitation({ token, businessName }: { token: string; businessName: string }) {
  const t = useTranslations("team.join");
  const [state, action, pending] = useActionState(acceptInvitationAction.bind(null, token), undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div aria-live="polite">
        <FormStatus state={state} />
      </div>
      <Button type="submit" size="lg" disabled={pending}>{pending ? t("joining") : t("joinName", { name: businessName })}</Button>
    </form>
  );
}
