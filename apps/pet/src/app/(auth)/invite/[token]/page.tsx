import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card, buttonVariants } from "@lyra/ui";
import { getSessionUser } from "@lyra/platform/auth/session";
import { AcceptInvitation } from "@/components/team/AcceptInvitation";
import { signOutAction } from "@/features/auth/actions";
import { invitationPreview } from "@/features/team/invitations";
import { ROLE_LABELS, maskEmail } from "@/features/team/schemas";
import { INVITE_TOKEN, hashInviteToken } from "@/features/team/tokens";

export const metadata: Metadata = { title: "Join the team" };

const ENDED: Record<string, string> = {
  accepted: "This invitation has already been used. If it was yours, sign in to get to the business.",
  revoked: "This invitation was cancelled or replaced by a newer one. Check your email for the latest, or ask for a new one.",
  expired: "This invitation has expired. Ask the person who invited you to send a new one.",
  closed: "This business has closed on Lyra Pet, so the invitation no longer works.",
};

/** An invite link (ADR 0012): what it's for, then sign in or sign up with the invited address, then join. */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = INVITE_TOKEN.test(token) ? await invitationPreview(hashInviteToken(token)) : null;
  if (!invite) {
    return (
      <Card className="flex flex-col gap-4 p-8">
        <h1 className="font-display text-2xl font-bold">This link isn&apos;t valid</h1>
        <p className="text-sm text-muted">Check you copied the whole link from your invitation email, or ask for a new one.</p>
        <Link href="/login" className={buttonVariants({ variant: "secondary" })}>Sign in</Link>
      </Card>
    );
  }
  const next = `/invite/${token}`;
  if (invite.status !== "pending") {
    return (
      <Card className="flex flex-col gap-4 p-8">
        <h1 className="font-display text-2xl font-bold">Join {invite.businessName}</h1>
        <p className="text-sm text-ink">{ENDED[invite.status]}</p>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonVariants({ variant: "secondary" })}>Sign in</Link>
      </Card>
    );
  }
  const user = await getSessionUser();
  const role = ROLE_LABELS[invite.role].toLowerCase();
  const masked = maskEmail(invite.email);
  return (
    <Card className="flex flex-col gap-5 p-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Join {invite.businessName}</h1>
        <p className="mt-1 text-sm text-muted">
          {invite.inviterName ?? "The team"} invited you to join as {role}.
        </p>
      </div>
      {!user ? (
        <>
          <p className="text-sm text-ink">Sign in, or create a free account, with the email address the invitation was sent to ({masked}).</p>
          <div className="flex flex-col gap-3">
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className={buttonVariants({ size: "lg" })}>Create an account</Link>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonVariants({ variant: "secondary", size: "lg" })}>I already have an account</Link>
          </div>
        </>
      ) : user.email.toLowerCase() === invite.email.toLowerCase() ? (
        <AcceptInvitation token={token} businessName={invite.businessName} />
      ) : (
        <>
          <p role="alert" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
            You&apos;re signed in as {user.email}, but this invitation is for {masked}. Sign out, then sign in with that address.
          </p>
          <form action={signOutAction}>
            <input type="hidden" name="next" value={next} />
            <Button type="submit" variant="secondary" size="lg" className="w-full">Sign out</Button>
          </form>
        </>
      )}
    </Card>
  );
}
