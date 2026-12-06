import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { NotificationList } from "@/components/notifications/NotificationList";
import { PageHeader } from "@/components/PageHeader";
import { myNotifications } from "@/features/notifications/queries";
import { nowMs } from "@/features/scheduling/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("snotif"))("title") };
}

export default async function StaffNotifications({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business } = await requireBusiness(slug);
  const [items, t] = await Promise.all([myNotifications("staff", business.id), getTranslations("snotif")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro")} />
      <NotificationList items={items} audience="staff" slug={slug} path={`/b/${slug}`} now={nowMs()} />
    </div>
  );
}
