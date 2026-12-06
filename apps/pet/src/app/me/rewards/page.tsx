import { Gift, Trophy } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge, Card, EmptyState } from "@lyra/ui";
import { Mascot } from "@/components/mascots/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { awardText } from "@/components/portal/award-text";
import { levelFor } from "@/features/loyalty/engine";
import { DAY_MONTH } from "@/i18n/dates";
import { titled } from "@/i18n/metadata";
import { myLoyalty } from "@/features/loyalty/queries";
import { getSessionUser } from "@lyra/platform/auth/session";
import { GuestRewards } from "@/components/guest/GuestPages";

export const generateMetadata = titled("rewards");
const LEVELS = ["l0", "l1", "l2", "l3", "l4"] as const;
const REASONS = ["appointment", "birthday", "redemption", "reversal", "adjustment"] as const;
const isReason = (r: string): r is (typeof REASONS)[number] => (REASONS as readonly string[]).includes(r);

/** Loyalty points, levels, rewards and pets' milestone badges across the salons you visit. */
export default async function Rewards() {
  if (!(await getSessionUser())) return <GuestRewards />;
  const [{ salons, petAwards }, t, award, titles, common, format] = await Promise.all([myLoyalty(), getTranslations("portal.rewards"), getTranslations("portal.rewards.award"), getTranslations("titles"), getTranslations("common"), getFormatter()]);
  const level = (index: number) => t(`levels.${LEVELS[Math.min(index, LEVELS.length - 1)] ?? "l0"}`);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <PageHeader title={titles("rewards")} description={t("description")} back={{ href: "/me", label: common("home") }} />
      {salons.filter((s) => s.enabled).length ? (
        <ul className="flex flex-col gap-4">
          {salons.filter((s) => s.enabled).map((s) => {
            const lvl = levelFor(s.lifetime);
            return (
              <li key={s.businessSlug}>
                <Card className="flex flex-col gap-4 bg-butter-tint">
                  <div className="flex flex-wrap items-center gap-4">
                    <Mascot name="biscuit" mood={s.balance > 0 ? "excited" : "happy"} pose="peek" className="w-20" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-2xl font-bold text-ink">{s.businessName}</h2>
                      <p className="font-semibold text-ink/80">{level(lvl.index)}</p>
                    </div>
                    <p className="text-right">
                      <span className="block font-display text-4xl font-bold text-ink tabular">{s.balance}</span>
                      <span className="text-sm text-ink/80">{t("points")}</span>
                    </p>
                  </div>
                  {lvl.next ? (
                    <div>
                      <div className="h-3 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label={t("progressTo", { level: level(lvl.index + 1) })} aria-valuemin={lvl.min} aria-valuemax={lvl.next.min} aria-valuenow={s.lifetime}>
                        <div className="animate-fill h-full rounded-full bg-primary" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-ink/80">{t("moreTo", { count: lvl.next.min - s.lifetime, level: level(lvl.index + 1) })}</p>
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-ink">{t("top")}</p>
                  )}
                  <p className="text-sm text-ink/80">
                    {t("perGroom", { count: s.rules.perAppointment })}{s.rules.perDollar > 0 ? t("perDollar", { count: s.rules.perDollar }) : ""}{s.rules.birthday > 0 ? t("birthday", { count: s.rules.birthday }) : ""}
                  </p>
                  {s.rewards.length ? (
                    <div>
                      <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                        <Gift className="size-5" aria-hidden /> {t("rewards")}
                      </h3>
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                        {s.rewards.map((r) => (
                          <li key={r.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface/80 px-3 py-2">
                            <span className="text-sm font-semibold text-ink">{r.name}</span>
                            <Badge tone={s.balance >= r.cost ? "success" : "neutral"}>{s.balance >= r.cost ? t("ready") : t("cost", { count: r.cost })}</Badge>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-ink/80">{t("askSalon")}</p>
                    </div>
                  ) : null}
                  {s.history.length ? (
                    <details className="text-sm">
                      <summary className="cursor-pointer font-semibold text-primary-text">{t("history")}</summary>
                      <ul className="mt-2 flex flex-col gap-1">
                        {s.history.map((h, i) => (
                          <li key={i} className="flex justify-between gap-2">
                            <span className="text-ink/80">{h.note ?? (isReason(h.reason) ? t(`reason.${h.reason}`) : h.reason)} · {format.dateTime(new Date(h.at), DAY_MONTH)}</span>
                            <span className="font-semibold text-ink tabular">{h.delta > 0 ? `+${h.delta}` : h.delta}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState art={<Mascot name="biscuit" mood="curious" className="w-28" />} title={t("emptyTitle")} description={t("emptyBody")} />
      )}
      {petAwards.length ? (
        <section aria-labelledby="badges" className="flex flex-col gap-3">
          <h2 id="badges" className="flex items-center gap-2 font-display text-2xl font-semibold text-ink">
            <Trophy className="size-6" aria-hidden /> {t("badges")}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {petAwards.map((a) => {
              const l = awardText(award, a.key, a.petName);
              if (!l) return null;
              return (
                <li key={`${a.petName}-${a.key}-${a.at}`} className="flex items-center gap-3 rounded-[var(--radius-card)] bg-surface p-4 shadow-[0_0_0_2px_var(--butter)]">
                  <Mascot name="luna" mood="proud" pose="peek" className="w-12 shrink-0" />
                  <span>
                    <span className="block font-bold text-ink">{t("badgeLine", { pet: a.petName, title: l.title })}</span>
                    <span className="block text-sm text-muted">{l.body}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
