"use client";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Button, FormField, Input, Select } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { reviewRequestAction } from "@/features/requests/actions";
import { openRequestAction } from "@/features/shifts/actions";

/** Confirm a request with a groomer and time (the database re-checks hours and clashes), or decline it with a reason. */
export function ReviewControls({ slug, requestId, team, defaultDate, defaultTime, acceptHours }: { slug: string; requestId: string; team: Array<{ id: string; name: string }>; defaultDate: string; defaultTime: string; acceptHours: number }) {
  const t = useTranslations("req");
  const [state, action, pending] = useActionState(reviewRequestAction.bind(null, slug, requestId), undefined);
  const [openState, openAction, opening] = useActionState(openRequestAction.bind(null, slug, requestId), undefined);
  const [mode, setMode] = useState<"confirm" | "decline" | "open">("confirm");
  const declining = mode === "decline";
  const setDeclining = (on: boolean) => setMode(on ? "decline" : "confirm");
  if (openState?.ok) return <p role="status" className="text-sm font-semibold text-success">{t("sentToBoard")}</p>;
  if (mode === "open")
    return (
      <form action={openAction} className="relative z-10 flex flex-col gap-3 border-t border-ink/10 pt-3">
        <FormStatus state={openState} />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id={`og-${requestId}`} label={t("whoCanAccept")}>
            {(p) => (
              <Select {...p} name="groomerId" defaultValue="">
                <option value="">{t("anyEligible")}</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {t("only", { name: m.name })}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id={`oh-${requestId}`} label={t("hoursToAccept")} error={openState?.fields?.hours}>
            {(p) => <Input {...p} name="hours" inputMode="numeric" defaultValue={acceptHours} />}
          </FormField>
        </div>
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={opening}>
            {opening ? t("sending") : t("sendToBoard")}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setMode("confirm")}>
            {t("back")}
          </Button>
        </div>
      </form>
    );
  if (state?.ok) return <p role="status" className="text-sm font-semibold text-success">{t("done")}</p>;
  return (
    <div className="relative z-10 flex flex-col gap-3 border-t border-ink/10 pt-3">
      <FormStatus state={state} />
      {declining ? (
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="action" value="reject" />
          <FormField id={`reason-${requestId}`} label={t("reason")}>
            {(p) => <Input {...p} name="reason" maxLength={500} placeholder={t("reasonExample")} />}
          </FormField>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" size="sm" disabled={pending}>
              {pending ? t("declining") : t("declineRequest")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDeclining(false)}>
              {t("back")}
            </Button>
          </div>
        </form>
      ) : (
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="action" value="confirm" />
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField id={`g-${requestId}`} label={t("groomer")} error={state?.fields?.groomerId}>
              {(p) => (
                <Select {...p} name="groomerId" defaultValue="">
                  <option value="">{t("choose")}</option>
                  {team.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField id={`d-${requestId}`} label={t("date")} error={state?.fields?.date}>
              {(p) => <Input {...p} type="date" name="date" defaultValue={defaultDate} />}
            </FormField>
            <FormField id={`t-${requestId}`} label={t("time")} error={state?.fields?.time}>
              {(p) => <Input {...p} type="time" name="time" step={900} defaultValue={defaultTime} />}
            </FormField>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? t("confirming") : t("confirm")}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setMode("open")}>
              {t("openToGroomers")}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setDeclining(true)}>
              {t("decline")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
