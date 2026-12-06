import { Badge } from "@lyra/ui";
import { useTranslations } from "next-intl";
import { STATUS_TEXT } from "@/features/portal/schemas";

/** A request's status as a pet owner reads it, in their language. */
export function StatusBadge({ status }: { status: string }) {
  const t = useTranslations("portal.status");
  const key = `${status}` as Parameters<typeof t>[0];
  return <Badge tone={STATUS_TEXT[status]?.tone ?? "neutral"}>{t.has(key) ? t(key) : status}</Badge>;
}
