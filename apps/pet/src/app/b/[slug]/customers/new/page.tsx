import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { PageHeader } from "@/components/PageHeader";
import { listTeam } from "@/features/team/queries";
import { Mascot } from "@/components/mascots/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("cust"))("addTitle") };
}

export default async function NewCustomer({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const t = await getTranslations("cust");
  const back = { href: `/b/${slug}/customers`, label: t("title") };
  if (!can(role, "customers.contact"))
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <PageHeader title={t("addTitle")} back={back} />
        <EmptyState art={<Mascot name="coco" mood="curious" className="w-28" />} title={t("askReceptionTitle")} description={t("askReceptionBody")} />
      </div>
    );
  const team = await listTeam(business.id);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader title={t("addTitle")} description={t("addIntro")} back={back} />
      <CustomerForm slug={slug} groomers={team} />
    </div>
  );
}
