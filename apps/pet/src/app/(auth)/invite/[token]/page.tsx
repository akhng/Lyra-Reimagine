import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button, Card, buttonVariants } from "@lyra/ui";
import { getSessionUser } from "@lyra/platform/auth/session";
import { AcceptInvitation } from "@/components/team/AcceptInvitation";
import { signOutAction } from "@/features/auth/actions";
import { invitationPreview } from "@/features/team/invitations";
import { maskEmail } from "@/features/team/schemas";
import { roleText } from "@/components/staff-text";
import { INVITE_TOKEN, hashInviteToken } from "@/features/team/tokens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("team.join"))("title") };
}

const ENDED = ["accepted", "revoked", "expired", "closed"] as const;

/** An invite link (ADR 0012): what it's for, then sign in or sign up with the invited address, then join. */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [t, staff, common] = await Promise.all([getTranslations("team.join"), getTranslations("staff"), getTranslations("common")]);
  const invite = INVITE_TOKEN.test(token) ? await invitationPreview(hashInviteToken(token)) : null;
  if (!invite) {
    return (
      <Card className="flex flex-col gap-4 p-8">
        <h1 className="font-display text-2xl font-bold">{t("invalid")}</h1>
        <p className="text-sm text-muted">{t("invalidBody")}</p>
        <Link href="/login" className={buttonVariants({ variant: "secondary" })}>{common("signIn")}</Link>
      </Card>
    );
  }
  const next = `/invite/${token}`;
  const ended = ENDED.find((s) => s === invite.status);
  if (invite.status !== "pending") {
    return (
      <Card className="flex flex-col gap-4 p-8">
        <h1 className="font-display text-2xl font-bold">{t("joinName", { name: invite.businessName })}</h1>
        <p className="text-sm text-ink">{ended ? t(`ended.${ended}`) : null}</p>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonVariants({ variant: "secondary" })}>{common("signIn")}</Link>
      </Card>
    );
  }
  const user = await getSessionUser();
  const role = roleText(staff, invite.role).toLocaleLowerCase();
  const masked = maskEmail(invite.email);
  return (
    <Card className="flex flex-col gap-5 p-8">
      <div>
        <h1 className="font-display text-2xl font-bold">{t("joinName", { name: invite.businessName })}</h1>
        <p className="mt-1 text-sm text-muted">{t("invitedAs", { inviter: invite.inviterName ?? t("theTeam"), role })}</p>
      </div>
      {!user ? (
        <>
          <p className="text-sm text-ink">{t("signInWith", { email: masked })}</p>
          <div className="flex flex-col gap-3">
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className={buttonVariants({ size: "lg" })}>{t("create")}</Link>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonVariants({ variant: "secondary", size: "lg" })}>{t("haveAccount")}</Link>
          </div>
        </>
      ) : user.email.toLowerCase() === invite.email.toLowerCase() ? (
        <AcceptInvitation token={token} businessName={invite.businessName} />
      ) : (
        <>
          <p role="alert" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
            {t("wrongUser", { current: user.email, invited: masked })}
          </p>
          <form action={signOutAction}>
            <input type="hidden" name="next" value={next} />
            <Button type="submit" variant="secondary" size="lg" className="w-full">{common("signOut")}</Button>
          </form>
        </>
      )}
    </Card>
  );
}
