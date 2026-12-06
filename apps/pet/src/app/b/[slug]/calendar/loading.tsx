import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/PageSkeleton";

export default function Loading() {
  const t = useTranslations("sched");
  return <PageSkeleton title={t("calendar")} width="max-w-7xl" variant="calendar" />;
}
