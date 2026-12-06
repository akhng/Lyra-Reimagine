import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@lyra/ui";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { getBookingContext } from "@/features/booking/queries";
import { Mascot } from "@/components/mascots/Mascot";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Same arguments as the page, so the per-request cache serves both from one RPC call.
  const [ctx, t] = await Promise.all([getBookingContext((await params).slug), getTranslations("publicBook")]);
  return { title: ctx ? t("bookWith", { name: ctx.business.name }) : t("bookOnline"), robots: { index: !!ctx?.online } };
}

/** /book/[slug] — the salon's public booking page (no account needed). */
export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  const ctx = await getBookingContext(slug);
  if (!ctx) notFound();
  const t = await getTranslations("publicBook");
  const contact = ctx.business.phone ? t("callToBook", { phone: ctx.business.phone }) : ctx.business.email ? t("emailToBook", { email: ctx.business.email }) : "";
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm font-medium text-primary-text">{t("bookOnline")}</p>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{ctx.business.name}</h1>
      </header>
      {ctx.online ? (
        // eslint-disable-next-line react-hooks/purity -- the request time anchors the available slots for this render
        <BookingFlow ctx={ctx} nowMs={Date.now()} />
      ) : (
        <EmptyState art={<Mascot name="luna" mood="curious" className="w-28" />} title={t("unavailableTitle")} description={[t("unavailable", { name: ctx.business.name }), contact].filter(Boolean).join(" ")} />
      )}
    </div>
  );
}
