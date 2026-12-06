import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@lyra/ui";

/** Also shown for another business's pages: a missing page and one you can't access look the same. */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-3xl font-bold text-ink">{t("title")}</h1>
      <p className="text-muted">{t("body")}</p>
      <Link href="/home" className={buttonVariants()}>
        {t("action")}
      </Link>
    </main>
  );
}
