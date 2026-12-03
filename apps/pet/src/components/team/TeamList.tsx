"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge, Button, Select } from "@lyra/ui";
import { removeMemberAction, revokeInvitationAction, setMemberRoleAction } from "@/features/team/actions";
import { ROLE_LABELS } from "@/features/team/schemas";

type RoleOption = keyof typeof ROLE_LABELS;
type Member = { id: string; name: string; role: RoleOption; you: boolean; editable: boolean };
type Invite = { id: string; email: string; role: RoleOption; displayName: string | null; expiresLabel: string; expired: boolean; editable: boolean };

/** The team with role changes and removal, and pending invitations with cancel. The database enforces who may do what. */
export function TeamList({ slug, members, invites, assignable }: { slug: string; members: Member[]; invites: Invite[]; assignable: RoleOption[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) router.refresh();
      else setError(r.error);
    });

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite">{error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}</div>
      <ul className="divide-y divide-border" aria-label="Team members">
        {members.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-ink">{m.name}{m.you ? <span className="text-muted"> (you)</span> : null}</span>
            {m.editable ? (
              <span className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor={`role-${m.id}`}>Role for {m.name}</label>
                <Select id={`role-${m.id}`} value={m.role} disabled={pending} onChange={(e) => run(() => setMemberRoleAction(slug, m.id, e.target.value))} className="w-auto">
                  {assignable.includes(m.role) ? null : <option value={m.role}>{ROLE_LABELS[m.role]}</option>}
                  {assignable.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </Select>
                <Button type="button" variant="ghost" disabled={pending} aria-label={`Remove ${m.name}`} onClick={() => { if (window.confirm(`Remove ${m.name} from the team? They'll lose access straight away.`)) run(() => removeMemberAction(slug, m.id)); }}>
                  Remove
                </Button>
              </span>
            ) : (
              <Badge tone={m.role === "owner" ? "primary" : "neutral"} className="self-start sm:self-auto">{ROLE_LABELS[m.role]}</Badge>
            )}
          </li>
        ))}
      </ul>
      {invites.length > 0 ? (
        <section aria-labelledby="pending-title" className="flex flex-col gap-2">
          <h3 id="pending-title" className="font-display font-semibold text-ink">Invitations</h3>
          <ul className="divide-y divide-border">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="font-medium text-ink">{i.displayName ? `${i.displayName} · ` : ""}{i.email}</span>
                  <span className="block text-muted">{ROLE_LABELS[i.role]} · {i.expired ? "Expired. Invite them again for a new link." : `Waiting to join, link works until ${i.expiresLabel}`}</span>
                </span>
                {i.editable ? (
                  <Button type="button" variant="ghost" disabled={pending} className="self-start sm:self-auto" aria-label={`Cancel the invitation to ${i.email}`} onClick={() => run(() => revokeInvitationAction(slug, i.id))}>
                    Cancel
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
