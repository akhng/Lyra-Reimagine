"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@lyra/ui";
import { resolveReportAction } from "@/features/messages/actions";

export function ResolveReport({ reportId, path }: { reportId: string; path: string }) {
  const t = useTranslations("smsg");
  const common = useTranslations("common");
  const [pending, start] = useTransition();
  return (
    <Button variant="secondary" className="self-start" disabled={pending} onClick={() => start(async () => void (await resolveReportAction(reportId, path)))}>
      {pending ? common("saving") : t("handled")}
    </Button>
  );
}
