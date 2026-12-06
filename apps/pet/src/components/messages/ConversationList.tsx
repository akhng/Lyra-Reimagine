import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { DAY_TIME } from "@/i18n/dates";
import { Badge, cn } from "@lyra/ui";

export type ConversationItem = { id: string; href: string; title: string; preview: string | null; at: string | null; unread: boolean; blocked: boolean; reports?: number };

/** A list of conversations, newest first, unread ones highlighted. */
export function ConversationList({ items, timezone }: { items: ConversationItem[]; timezone: string }) {
  const t = useTranslations("messages");
  const format = useFormatter();
  const fmt = (iso: string) => format.dateTime(new Date(iso), { ...DAY_TIME, timeZone: timezone });
  return (
    <ul className="flex flex-col gap-2">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={c.href} className={cn("lift flex items-center gap-3 rounded-[var(--radius-card)] p-4 shadow-[var(--shadow-card)]", c.unread ? "bg-primary-tint" : "bg-surface")}>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-display text-lg font-semibold text-ink">{c.title}</span>
                {c.unread ? <Badge tone="coral">{t("new")}</Badge> : null}
                {c.blocked ? <Badge tone="neutral">{t("blocked")}</Badge> : null}
                {c.reports ? <Badge tone="warning">{t("reported")}</Badge> : null}
              </span>
              <span className="block truncate text-sm text-muted">{c.preview ?? t("noMessages")}</span>
            </span>
            {c.at ? <span className="shrink-0 text-xs text-muted tabular">{fmt(c.at)}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
