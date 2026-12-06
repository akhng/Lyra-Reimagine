import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Clock, Globe, Tags } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardDescription, CardTitle, EmptyState } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { ServiceForm } from "@/components/services/ServiceForm";
import { formatAud } from "@/features/services/pricing";
import { listServices } from "@/features/services/queries";
import { Mascot } from "@/components/mascots/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("svc"))("title") };
}

export default async function Services({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [services, t] = await Promise.all([listServices(business.id), getTranslations("svc")]);
  const canEdit = can(role, "business.edit");
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <PageHeader title={t("title")} description={t("intro")} />
      {services.length === 0 ? (
        <EmptyState art={<Mascot name="biscuit" mood="curious" className="w-28" />} icon={<Tags />} title={t("emptyTitle")} description={canEdit ? t("emptyEdit") : t("emptyView")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => {
            const sizes = s.service_price_rules.filter((r) => r.kind === "size");
            const prices = [s.base_price_cents, ...sizes.map((r) => r.price_cents)];
            const range = sizes.length ? t("range", { min: formatAud(Math.min(...prices)), max: formatAud(Math.max(...prices)) }) : s.price_from ? t("from", { price: formatAud(s.base_price_cents) }) : formatAud(s.base_price_cents);
            const body = (
              <>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{s.name}</span>
                  {!s.active ? <Badge>{t("inactive")}</Badge> : null}
                  {s.category ? <Badge tone="primary">{s.category}</Badge> : null}
                </span>
                <span className="mt-1 block font-display text-lg font-semibold tabular">{range}</span>
                <span className="mt-1 flex flex-wrap gap-3 text-sm text-muted">
                  <span className="inline-flex items-center gap-1"><Clock className="size-4" aria-hidden /> {t("minutes", { count: s.duration_minutes })}</span>
                  {s.bookable_online ? <span className="inline-flex items-center gap-1"><Globe className="size-4" aria-hidden /> {t("online")}</span> : null}
                  {s.service_price_rules.length ? <span>{t("rules", { count: s.service_price_rules.length })}</span> : null}
                </span>
              </>
            );
            const cls = "block h-full rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)]";
            return (
              <li key={s.id}>
                {canEdit ? <Link href={`/b/${slug}/services/${s.id}`} className={`${cls} hover:border-primary`}>{body}</Link> : <div className={cls}>{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit ? (
        <Card aria-labelledby="new-service-title">
          <CardTitle id="new-service-title">{t("add")}</CardTitle>
          <CardDescription>{t("addHint")}</CardDescription>
          <div className="mt-4">
            <ServiceForm slug={slug} idPrefix="new" />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
