import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { can } from "@lyra/platform/tenancy/roles";
import { ReviewReply } from "@/components/loyalty/ReviewReply";
import { Stars } from "@/components/loyalty/Stars";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { reviewSummary } from "@/features/loyalty/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("rev"))("title") };
}

/** Reviews from customers of completed appointments, with replies by owners and managers. */
export default async function Reviews({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const { count, average, reviews } = await reviewSummary(business.id);
  const canReply = can(role, "business.edit");
  const [t, format] = await Promise.all([getTranslations("rev"), getFormatter()]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t("heading")} description={t("intro")} />
      {count ? (
        <>
          <section className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] bg-butter-tint p-5">
            <Mascot name="coco" mood={average !== null && average >= 4.5 ? "proud" : "happy"} className="w-20" />
            <div>
              <p className="font-display text-4xl font-bold text-ink tabular">{average !== null ? format.number(average, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null}</p>
              <Stars rating={average ?? 0} />
              <p className="text-sm text-ink/80">{t("count", { count })}</p>
            </div>
          </section>
          <ul className="flex flex-col gap-3">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-surface p-5 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-center gap-3">
                  <Stars rating={r.rating} />
                  <span className="font-semibold text-ink">{r.petName}</span>
                  <span className="text-xs text-muted">{format.dateTime(new Date(r.createdAt), { day: "numeric", month: "short", year: "numeric", timeZone: business.timezone })}</span>
                </div>
                {r.comment ? <p className="text-ink">{r.comment}</p> : <p className="text-sm text-muted">{t("noComment")}</p>}
                {canReply ? <ReviewReply slug={slug} reviewId={r.id} reply={r.reply} /> : r.reply ? <p className="text-sm text-muted">{t("reply", { reply: r.reply })}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState art={<Mascot name="mochi" mood="curious" className="w-28" />} title={t("emptyTitle")} description={t("emptyBody")} />
      )}
    </div>
  );
}
