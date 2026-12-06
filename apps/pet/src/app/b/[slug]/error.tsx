"use client";
import { Button, EmptyState } from "@lyra/ui";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Mascot } from "@/components/mascots/Mascot";

/** A page under the business failed to load. No details are shown (they may contain internals). */
export default function BusinessError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("staff.error");
  const common = useTranslations("common");
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState art={<Mascot name="luna" mood="curious" className="w-28" />} icon={<TriangleAlert />} title={t("title")} description={t("body")} action={<Button onClick={reset}>{common("tryAgain")}</Button>} />
    </div>
  );
}
