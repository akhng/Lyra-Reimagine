import Link from "next/link";
import { useTranslations } from "next-intl";
import { LEGAL_LANG, LEGAL_NAMES } from "./legal-names";

const DOCUMENTS = [
  { href: "/privacy", name: LEGAL_NAMES.privacy },
  { href: "/terms", name: LEGAL_NAMES.customerTerms },
  { href: "/terms/business", name: LEGAL_NAMES.businessTerms },
] as const;
const link = "inline-flex min-h-11 items-center underline-offset-2 hover:underline";

/** Footer links to the legal pages, on every public page. Document names stay in English (ADR 0015). */
export function LegalLinks({ className = "" }: { className?: string }) {
  const t = useTranslations("legalLinks");
  return (
    <nav aria-label={t("label")} className={className}>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {DOCUMENTS.map((d) => (
          <li key={d.href}>
            <Link href={d.href} lang={LEGAL_LANG} className={link}>
              {d.name}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/delete-account" className={link}>
            {t("deleteAccount")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
