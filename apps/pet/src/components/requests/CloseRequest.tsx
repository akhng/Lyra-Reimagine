"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@lyra/ui";
import { closeRequestAction } from "@/features/shifts/actions";

/** Take an open request back from the shift board. */
export function CloseRequest({ slug, requestId }: { slug: string; requestId: string }) {
  const t = useTranslations("req");
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => start(async () => void (await closeRequestAction(slug, requestId)))}>
      {pending ? t("takingBack") : t("takeBack")}
    </Button>
  );
}
