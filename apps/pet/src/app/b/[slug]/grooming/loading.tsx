import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/PageSkeleton";

export default function Loading() {
  const t = useTranslations("groom");
  return <PageSkeleton title={t("title")} />;
}
