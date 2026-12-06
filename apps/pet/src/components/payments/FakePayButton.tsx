"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@lyra/ui";
import { fakePayAction } from "@/features/payments/actions";

export function FakePayButton({ session, next }: { session: string; next: string }) {
  const t = useTranslations("pay");
  const [pending, start] = useTransition();
  return (
    <Button disabled={pending} onClick={() => start(async () => { await fakePayAction(session); window.location.assign(next); })}>
      {pending ? t("paying") : t("payTest")}
    </Button>
  );
}
