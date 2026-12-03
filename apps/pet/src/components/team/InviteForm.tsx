"use client";
import { useActionState, useState } from "react";
import { Button, FormField, Input, Select } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { inviteAction } from "@/features/team/actions";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/features/team/schemas";

type RoleOption = keyof typeof ROLE_LABELS;

/** Invite someone by email. Afterwards the link is shown once, to share if the email doesn't arrive. */
export function InviteForm({ slug, roles }: { slug: string; roles: RoleOption[] }) {
  const [state, action, pending] = useActionState(inviteAction.bind(null, slug), undefined);
  const [role, setRole] = useState<RoleOption>(roles.includes("groomer") ? "groomer" : (roles[0] ?? "groomer"));
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="grid gap-4 sm:grid-cols-2" onSubmit={() => setCopied(false)}>
        <FormField id="invite-email" label="Email address" error={state?.fields?.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="off" required />}
        </FormField>
        <FormField id="invite-name" label="Name (optional)" hint="How they'll appear on the calendar." error={state?.fields?.displayName}>
          {(p) => <Input {...p} name="displayName" autoComplete="off" />}
        </FormField>
        <FormField id="invite-role" label="Role" hint={ROLE_DESCRIPTIONS[role]} error={state?.fields?.role}>
          {(p) => (
            <Select {...p} name="role" value={role} onChange={(e) => setRole(e.target.value as RoleOption)}>
              {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </Select>
          )}
        </FormField>
        <div className="flex items-end">
          <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send invitation"}</Button>
        </div>
      </form>
      <div aria-live="polite">
        <FormStatus state={state?.ok ? undefined : state} />
        {state?.ok && state.link ? (
          <div role="status" className="flex flex-col gap-3 rounded-[var(--radius-control)] bg-success-tint p-4 text-sm text-text">
            <p className="font-semibold">
              {state.emailed ? `Invitation emailed to ${state.email}.` : `Invitation ready for ${state.email}. We couldn't email it, so send them this link yourself.`} It works for 7 days.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input aria-label="Invitation link" readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
              <Button type="button" variant="secondary" onClick={() => void navigator.clipboard?.writeText(state.link ?? "").then(() => setCopied(true))}>
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
            <p className="text-xs text-muted">This link is shown only now. To get a new one, invite the same address again.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
