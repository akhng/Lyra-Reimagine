import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/PageSkeleton";

export default function Loading() {
  const t = useTranslations("pay");
  return <PageSkeleton title={t("title")} width="max-w-4xl" rows={3} />;
}
