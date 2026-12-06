import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { ServiceForm } from "@/components/services/ServiceForm";
import { listServices } from "@/features/services/queries";
import { uuidOr404 } from "@/lib/params";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("svc"))("editTitle") };
}

export default async function EditService({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id: rawId } = await params;
  const id = uuidOr404(rawId);
  const { business, role } = await requireBusiness(slug);
  if (!can(role, "business.edit")) notFound();
  const service = (await listServices(business.id)).find((s) => s.id === id);
  if (!service) notFound();
  const t = await getTranslations("svc");
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader title={t("editName", { name: service.name })} back={{ href: `/b/${slug}/services`, label: t("title") }} />
      <Card>
        <ServiceForm slug={slug} service={service} idPrefix="edit" />
      </Card>
    </div>
  );
}
