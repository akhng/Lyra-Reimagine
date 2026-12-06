import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants, EmptyState } from "@lyra/ui";
import { Mascot } from "@/components/mascots/Mascot";
import { ConversationList } from "@/components/messages/ConversationList";
import { PageHeader } from "@/components/PageHeader";
import { myConversations } from "@/features/messages/queries";
import { getSessionUser } from "@lyra/platform/auth/session";
import { GuestMessages } from "@/components/guest/GuestPages";

import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("messages");

/** The pet owner's conversations with salons (ADR 0005). */
export default async function MyMessagesPage() {
  if (!(await getSessionUser())) return <GuestMessages />;
  const [list, t, titles, common] = await Promise.all([myConversations(), getTranslations("messages"), getTranslations("titles"), getTranslations("common")]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={titles("messages")} description={t("description")} back={{ href: "/me", label: common("home") }} />
      {list.length ? (
        <ConversationList timezone={list[0]?.timezone ?? "Australia/Melbourne"} items={list.map((c) => ({ id: c.id, href: `/me/messages/${c.id}`, title: c.businessName, preview: c.preview, at: c.lastMessageAt, unread: c.unread, blocked: c.blockedBy !== null }))} />
      ) : (
        <EmptyState art={<Mascot name="mochi" mood="curious" className="w-28" />} title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/me/salons" className={buttonVariants()}>{t("findSalon")}</Link>} />
      )}
    </div>
  );
}
