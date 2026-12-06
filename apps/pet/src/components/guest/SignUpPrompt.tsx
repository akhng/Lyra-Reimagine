"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { buttonVariants } from "@lyra/ui";
import { Mascot } from "../mascots/Mascot";
import { authHref } from "./auth-href";

/**
 * Guest mode (ADR 0014): a button that looks like the real action but, for a
 * signed-out guest, opens a friendly sign-up prompt. After signing up (or in)
 * they come back to `next`, ready to carry on.
 */
export function SignUpPrompt({ next, title, body, children, className, label }: { next: string; title: string; body: string; children: ReactNode; className?: string; label?: string }) {
  const t = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" aria-label={label} aria-haspopup="dialog" className={className} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="signup-prompt-title"
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself.
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-[var(--radius-card)] bg-surface p-0 text-text shadow-[var(--shadow-lift)] backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        <div className="relative flex flex-col items-center gap-3 p-6 text-center">
          <button type="button" onClick={close} aria-label={t("common.close")} className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink">
            <X className="size-5" aria-hidden />
          </button>
          <Mascot name="coco" mood="excited" pose="wave" className="w-24" />
          <h2 id="signup-prompt-title" className="font-display text-2xl font-bold text-ink">
            {title}
          </h2>
          <p className="text-sm text-muted">{body}</p>
          <Link href={authHref("signup", next)} className={buttonVariants({ size: "lg", className: "mt-2 w-full" })}>
            {t("common.createFreeAccount")}
          </Link>
          <Link href={authHref("login", next)} className={buttonVariants({ variant: "secondary", className: "w-full" })}>
            {t("guest.prompt.haveAccount")}
          </Link>
          <button type="button" onClick={close} className="min-h-11 text-sm font-semibold text-primary-text hover:underline">
            {t("guest.prompt.keepLooking")}
          </button>
        </div>
      </dialog>
    </>
  );
}
