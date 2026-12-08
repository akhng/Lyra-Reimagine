import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Card } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { ListingForm } from "@/components/requests/ListingForm";
import { takesCardPayments } from "@/features/payments/queries";
import { marketplaceProfile } from "@/features/requests/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("req"))("listingTitle") };
}

export default async function ListingSettings({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [listing, cards, t] = await Promise.all([marketplaceProfile(business.id), takesCardPayments(business.id), getTranslations("req")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("listingTitle")} description={t("listingIntro")} back={{ href: `/b/${slug}/settings`, label: t("settings") }} />
      {!cards ? (
        <p className="rounded-[var(--radius-card)] bg-butter-tint p-4 text-sm font-semibold text-ink">{t("needsStripe")} {role === "owner" ? <Link href={`/b/${slug}/payments`} className="underline">{t("connectStripe")}</Link> : t("askOwnerStripe")}</p>
      ) : null}
      <Card>
        <ListingForm slug={slug} listing={listing} canEdit={can(role, "business.edit")} />
      </Card>
      <p className="text-sm text-muted">
        {t.rich("listingFooter", {
          link: (c) => (
            <Link href={`/b/${slug}/services`} className="font-semibold text-primary-text hover:underline">
              {c}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
