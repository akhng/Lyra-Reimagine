import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/PageSkeleton";

export default function Loading() {
  const t = useTranslations("messages");
  return <PageSkeleton title={t("list")} width="max-w-4xl" />;
}
