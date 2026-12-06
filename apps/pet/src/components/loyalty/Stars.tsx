import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@lyra/ui";

/** Read-only star rating with a text equivalent. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const t = useTranslations("portal.review");
  const r = Math.round(rating * 2) / 2;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={t("outOf5", { rating: r })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn("size-4", i <= r ? "fill-butter text-warning" : i - 0.5 === r ? "fill-butter/50 text-warning" : "text-border")} />
      ))}
    </span>
  );
}
