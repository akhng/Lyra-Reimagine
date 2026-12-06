import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Card } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { AllocationForm } from "@/components/shifts/AllocationForm";
import { allocationSettings } from "@/features/shifts/queries";
import { listTeam } from "@/features/team/queries";
import { notFound } from "next/navigation";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("shift"))("allocTitle") };
}

export default async function AllocationSettings({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  if (!can(role, "hours.manage")) notFound();
  const [settings, team, t] = await Promise.all([allocationSettings(business.id), listTeam(business.id), getTranslations("shift")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("allocTitle")} description={t("allocIntro")} back={{ href: `/b/${slug}/settings`, label: t("settings") }} />
      <Card>
        <AllocationForm slug={slug} settings={settings} groomers={team.filter((m) => m.role !== "receptionist").map((m) => ({ id: m.id, name: m.name }))} />
      </Card>
    </div>
  );
}
