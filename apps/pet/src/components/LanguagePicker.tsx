"use client";
import { ChevronDown, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { cn } from "@lyra/ui";
import { setLocaleAction } from "@/features/i18n/actions";
import { isLocale, LOCALE_NAMES, LOCALE_SHORT, LOCALE_TAGS, LOCALES } from "@/i18n/locales";

/**
 * Language picker (ADR 0015). The real control is a native select laid over
 * the label, so it's familiar and accessible on every phone; `compact` shows
 * a short name for tight top bars.
 */
export function LanguagePicker({ className, compact = false }: { className?: string; compact?: boolean }) {
  const t = useTranslations("language");
  const current = useLocale();
  const locale = isLocale(current) ? current : "en";
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <span className={cn("relative inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40", pending && "opacity-60", className)}>
      <Languages className="size-4 shrink-0" aria-hidden />
      <span aria-hidden lang={LOCALE_TAGS[locale]}>
        {compact ? LOCALE_SHORT[locale] : LOCALE_NAMES[locale]}
      </span>
      <ChevronDown className="size-3.5 shrink-0" aria-hidden />
      <select
        aria-label={t("label")}
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          start(async () => {
            const r = await setLocaleAction(next);
            if (r.ok) router.refresh();
          });
        }}
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={LOCALE_TAGS[l]}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </span>
  );
}
