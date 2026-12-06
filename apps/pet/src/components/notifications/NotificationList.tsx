import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { cn, EmptyState } from "@lyra/ui";
import { Mascot } from "@/components/mascots/Mascot";
import type { AppNotification } from "@/features/notifications/queries";
import { notificationHref, renderNotification } from "@/features/notifications/templates";
import { MarkAllRead } from "./MarkAllRead";

import { DAY_MONTH } from "@/i18n/dates";
import { textKit } from "@/i18n/kit";

/** In-app notifications as friendly cards with a mascot; unread ones stand out. */
export function NotificationList({ items, audience, slug, path, now }: { items: AppNotification[]; audience: "customer" | "staff"; slug?: string; path: string; now: number }) {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const kit = textKit(useTranslations("ntext"), format);
  const ago = (iso: string) => {
    const m = Math.round((now - Date.parse(iso)) / 60_000);
    if (m < 1) return t("justNow");
    if (m < 60) return t("minutesAgo", { count: m });
    const h = Math.round(m / 60);
    if (h < 24) return t("hoursAgo", { count: h });
    return format.dateTime(new Date(iso), DAY_MONTH);
  };
  const unread = items.filter((n) => !n.readAt).length;
  if (!items.length) return <EmptyState art={<Mascot name="mochi" mood="sleepy" className="w-28" />} title={t("emptyTitle")} description={audience === "customer" ? t("emptyCustomer") : t("emptyStaff")} />;
  return (
    <div className="flex flex-col gap-3">
      {unread ? <MarkAllRead audience={audience} path={path} count={unread} /> : null}
      <ul className="flex flex-col gap-2">
        {items.map((n) => {
          const r = renderNotification(n.kind, n.data, kit);
          return (
            <li key={n.id}>
              <Link href={notificationHref(n.kind, n.data, audience, slug)} className={cn("lift flex items-start gap-3 rounded-[var(--radius-card)] p-4 shadow-[var(--shadow-card)]", n.readAt ? "bg-surface" : "bg-primary-tint")}>
                <Mascot name={r.mascot} mood={r.mood} pose="peek" className="w-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">
                    {!n.readAt ? <span className="sr-only">{t("unread")}</span> : null}
                    {r.title}
                  </span>
                  <span className="block text-sm text-ink/80">{r.body}</span>
                </span>
                <span className="shrink-0 text-xs text-muted">{ago(n.createdAt)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
