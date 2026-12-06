import { MailCheck } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card } from "@lyra/ui";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("checkEmail");

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const t = await getTranslations("auth");
  const common = await getTranslations("common");
  return (
    <Card className="p-8 text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary-tint text-primary-text">
        <MailCheck className="size-6" aria-hidden />
      </div>
      <h1 className="mt-4 font-display text-2xl font-bold">{t("checkEmail")}</h1>
      <p className="mt-2 text-sm text-muted">{email ? t.rich("sentLinkTo", { email, strong: (c) => <strong className="text-text">{c}</strong> }) : t("sentLink")}</p>
      <p className="mt-6 text-sm text-muted">
        {t("alreadyConfirmed")}{" "}
        <Link href="/login" className="font-medium text-primary-text hover:underline">
          {common("signIn")}
        </Link>
      </p>
    </Card>
  );
}
