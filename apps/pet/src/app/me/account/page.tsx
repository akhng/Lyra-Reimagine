import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { localeFromTag } from "@/i18n/locales";
import { Card, CardTitle } from "@lyra/ui";
import { requireUser } from "@lyra/platform/auth/session";
import { myClosedBusinesses } from "@lyra/platform/tenancy/context";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";
import { DeletionFacts } from "@/components/account/DeletionFacts";
import { PageHeader } from "@/components/PageHeader";
import { deletionSummary } from "@/features/account/queries";
import { deletionBlocker } from "@/features/account/blocker";
import { LEGAL_LANG } from "@/components/legal/legal-names";
import { DATE_TIME } from "@/i18n/dates";
import { titled } from "@/i18n/metadata";
import { legalDetails } from "@/features/legal/details";

export const generateMetadata = titled("account");

/** Account details and deletion (ADR 0009). Everyone signed in reaches it from /me, staff included. */
export default async function AccountPage() {
  const [user, summary, closed] = await Promise.all([requireUser(), deletionSummary(), myClosedBusinesses()]);
  const [blocker, t, common, format, locale] = await Promise.all([deletionBlocker(summary), getTranslations("account"), getTranslations("common"), getFormatter(), getLocale()]);
  const when = (iso: string, timeZone: string) => format.dateTime(new Date(iso), { ...DATE_TIME, timeZone });
  const contact = legalDetails().contactEmail;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t.rich("signedInAs", { email: user.email, strong: (c) => <strong className="text-text">{c}</strong> })} back={{ href: "/me", label: common("home") }} />

      {closed.length > 0 ? (
        <Card className="flex flex-col gap-3" aria-labelledby="closed-title">
          <CardTitle id="closed-title">{t("closedTitle")}</CardTitle>
          <p className="text-sm text-muted">{t("closedBody")}</p>
          <ul className="flex flex-col gap-2">
            {closed.map((b) => (
              <li key={b.slug}>
                <Link href={`/me/records/${b.slug}`} className="inline-flex min-h-11 items-center font-medium text-primary-text underline underline-offset-2">
                  {t("records", { name: b.name })}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-5">
        <div>
          <CardTitle>{t("deleteTitle")}</CardTitle>
          <p className="mt-1 text-sm text-muted">{t("deleteBody")}</p>
        </div>
        {/* What deletion keeps and removes mirrors the Privacy Policy, so it stays in English. */}
        <div className="flex flex-col gap-2">
          {localeFromTag(locale) === "en" ? null : <p className="text-sm text-muted">{t("factsEnglish")}</p>}
          <div lang={LEGAL_LANG}>
            <DeletionFacts />
          </div>
        </div>

        {summary.cancels > 0 || summary.staying.length > 0 || summary.staffOf > 0 ? (
          <div className="flex flex-col gap-2 rounded-[var(--radius-control)] bg-surface-2 p-4 text-sm">
            <h3 className="font-display font-semibold text-ink">{t("bookingsTitle")}</h3>
            {summary.cancels > 0 ? (
              <p>{t("cancels", { count: summary.cancels })}</p>
            ) : null}
            {summary.staying.length > 0 ? (
              <>
                <p>{t("staying")}</p>
                <ul className="list-disc pl-5">
                  {summary.staying.map((b) => (
                    <li key={`${b.salon}-${b.startsAt}`}>
                      {t("stayingItem", { salon: b.salon, when: when(b.startsAt, b.timezone) })}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {summary.staffOf > 0 ? <p>{t("staffOf", { count: summary.staffOf })}</p> : null}
          </div>
        ) : null}

        {blocker ? (
          <p role="alert" className="rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
            {blocker}{" "}
            {contact
              ? t.rich("emailUs", {
                  email: contact,
                  a: (c) => (
                    <a href={`mailto:${contact}`} className="font-medium text-primary-text underline underline-offset-2">
                      {c}
                    </a>
                  ),
                })
              : null}
          </p>
        ) : (
          <DeleteAccountForm />
        )}
      </Card>
    </div>
  );
}
