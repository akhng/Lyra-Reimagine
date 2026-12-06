import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card } from "@lyra/ui";
import { SafetyControls } from "@/components/messages/SafetyControls";
import { Thread } from "@/components/messages/Thread";
import { PageHeader } from "@/components/PageHeader";
import { myConversations, thread } from "@/features/messages/queries";

import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("messages");

/** One conversation with a salon, from the pet owner's side. */
export default async function MyConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, list, m] = await Promise.all([thread(id), myConversations(), getTranslations("messages")]);
  const c = list.find((x) => x.id === id);
  if (!t || !c) notFound();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={c.businessName} back={{ href: "/me/messages", label: m("list") }} actions={<Link href={`/me/salons/${c.businessSlug}`} className="text-sm font-semibold text-primary-text underline-offset-4 hover:underline">{m("viewSalon")}</Link>} />
      <p className="text-sm text-muted">
        {m("privacy", { salon: c.businessName })}
        {t.contactUnlocked ? null : ` ${m("contactHidden")}`}
      </p>
      <Thread
        conversationId={t.id}
        messages={t.messages}
        viewer="customer"
        timezone={c.timezone}
        canSend={t.blockedBy === null}
        disabledReason={t.blockedBy === "customer" ? m("youBlocked") : m("salonPaused", { salon: c.businessName })}
      />
      <Card>
        <h2 className="font-display text-lg font-semibold text-ink">{m("somethingWrong")}</h2>
        <div className="mt-3">
          <SafetyControls conversationId={t.id} path={`/me/messages/${t.id}`} blockedBy={t.blockedBy} side="customer" canBlock />
        </div>
      </Card>
    </div>
  );
}
