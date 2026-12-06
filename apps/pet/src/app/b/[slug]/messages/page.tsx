import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { Mascot } from "@/components/mascots/Mascot";
import { ConversationList } from "@/components/messages/ConversationList";
import { PageHeader } from "@/components/PageHeader";
import { businessConversations } from "@/features/messages/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("messages"))("list") };
}

/** Pet owners' messages to the salon (ADR 0005). Groomers see conversations with owners they have a current booking for. */
export default async function BusinessMessagesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { business, role } = await requireBusiness(slug);
  const [list, t, m] = await Promise.all([businessConversations(business.id), getTranslations("smsg"), getTranslations("messages")]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={m("list")} description={role === "groomer" ? t("groomerIntro") : t("intro")} />
      {list.length ? (
        <ConversationList timezone={business.timezone} items={list.map((c) => ({ id: c.id, href: `/b/${slug}/messages/${c.id}`, title: c.customerName, preview: c.preview, at: c.lastMessageAt, unread: c.unread, blocked: c.blockedBy !== null, reports: role === "owner" || role === "manager" ? c.openReports : 0 }))} />
      ) : (
        <EmptyState art={<Mascot name="luna" mood="happy" className="w-28" />} title={m("emptyTitle")} description={t("emptyBody")} />
      )}
    </div>
  );
}
