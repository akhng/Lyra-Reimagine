import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Card, CardDescription, CardTitle } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { LoyaltyForm } from "@/components/loyalty/LoyaltyForm";
import { RewardsManager } from "@/components/loyalty/RewardsManager";
import { PageHeader } from "@/components/PageHeader";
import { loyaltySettings, rewards } from "@/features/loyalty/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("loyal"))("title") };
}

export default async function LoyaltySettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [settings, list, t] = await Promise.all([loyaltySettings(business.id), rewards(business.id), getTranslations("loyal")]);
  const canEdit = can(role, "business.edit");
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("intro")} back={{ href: `/b/${slug}/settings`, label: t("settings") }} />
      <Card>
        <CardTitle>{t("rules")}</CardTitle>
        <div className="mt-4">
          <LoyaltyForm slug={slug} settings={settings} canEdit={canEdit} />
        </div>
      </Card>
      <Card>
        <CardTitle>{t("rewards")}</CardTitle>
        <CardDescription>{t("rewardsHint")}</CardDescription>
        <div className="mt-4">
          <RewardsManager slug={slug} rewards={list} canEdit={canEdit} />
        </div>
      </Card>
    </div>
  );
}
