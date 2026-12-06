"use client";
import { useTranslations } from "next-intl";
import { useActionState, useTransition } from "react";
import { Badge, Button } from "@lyra/ui";
import { FormStatus, TextField } from "@/components/FormBits";
import { addRewardAction, setRewardActiveAction } from "@/features/loyalty/actions";

type Reward = { id: string; name: string; description: string | null; cost_points: number; active: boolean };

/** The rewards customers can spend points on (redeemed by the front desk). */
export function RewardsManager({ slug, rewards, canEdit }: { slug: string; rewards: Reward[]; canEdit: boolean }) {
  const t = useTranslations("loyal");
  const [state, action, pending] = useActionState(addRewardAction.bind(null, slug), undefined);
  const [toggling, start] = useTransition();
  return (
    <div className="flex flex-col gap-5">
      {rewards.length ? (
        <ul className="flex flex-col gap-2">
          {rewards.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{r.name}</span>
                {r.description ? <span className="block text-sm text-muted">{r.description}</span> : null}
              </span>
              <Badge tone="butter">{t("pts", { count: r.cost_points })}</Badge>
              {!r.active ? <Badge>{t("paused")}</Badge> : null}
              {canEdit ? (
                <Button type="button" variant="ghost" size="sm" disabled={toggling} onClick={() => start(async () => void (await setRewardActiveAction(slug, r.id, !r.active)))}>
                  {r.active ? t("pause") : t("offerAgain")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t("noRewards")}</p>
      )}
      {canEdit ? (
        <form action={action} className="flex flex-col gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-border p-4" noValidate>
          <FormStatus state={state} saved={t("added")} />
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <TextField name="name" label={t("reward")} state={state} placeholder={t("rewardExample")} />
            <TextField name="cost" label={t("cost")} inputMode="numeric" state={state} />
          </div>
          <TextField name="description" label={t("details")} state={state} />
          <Button type="submit" variant="secondary" disabled={pending} className="self-start">
            {pending ? t("adding") : t("add")}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
