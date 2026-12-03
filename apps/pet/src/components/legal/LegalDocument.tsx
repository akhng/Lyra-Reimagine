import type { ReactNode } from "react";
import { Brand } from "@/components/Brand";
import { LegalLinks } from "./LegalLinks";

/** A detail from the environment, or a highlighted [PLACEHOLDER] so a missing value is obvious. */
export function Detail({ value, placeholder }: { value: string | null; placeholder: string }) {
  return value ? <>{value}</> : <mark className="rounded bg-warning-tint px-1 text-text">[{placeholder}]</mark>;
}

/** Shared frame for the Privacy Policy and terms: readable measure, clear headings, draft notice. */
export function LegalDocument({ title, intro, lastUpdated, draft, children }: { title: string; intro: ReactNode; lastUpdated: string; draft: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
        <Brand />
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 sm:px-6">
        <h1 className="font-display text-4xl font-bold text-ink sm:text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {lastUpdated}</p>
        {draft ? (
          <p role="note" className="mt-6 rounded-[var(--radius-control)] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-text">
            <strong>Draft.</strong> This document is waiting for legal review and may change before Lyra Pet launches.
          </p>
        ) : null}
        <div className="mt-6 text-lg text-text">{intro}</div>
        <article className="mt-8 space-y-4 text-text [&_a]:font-medium [&_a]:text-primary-text [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ink [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6">{children}</article>
      </main>
      <footer className="border-t border-border py-4">
        <LegalLinks className="mx-auto max-w-3xl px-4 text-sm text-muted sm:px-6" />
      </footer>
    </div>
  );
}
