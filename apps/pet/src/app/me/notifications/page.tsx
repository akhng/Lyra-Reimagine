import { getTranslations } from "next-intl/server";
import { NotificationList } from "@/components/notifications/NotificationList";
import { PageHeader } from "@/components/PageHeader";
import { myNotifications } from "@/features/notifications/queries";
import { nowMs } from "@/features/scheduling/time";

import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("notifications");

export default async function MyNotifications() {
  const [items, t, titles, common] = await Promise.all([myNotifications("customer"), getTranslations("notifications"), getTranslations("titles"), getTranslations("common")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={titles("notifications")} description={t("description")} back={{ href: "/me", label: common("home") }} />
      <NotificationList items={items} audience="customer" path="/me" now={nowMs()} />
    </div>
  );
}
