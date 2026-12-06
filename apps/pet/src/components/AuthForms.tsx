"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, Card, FormField, Input } from "@lyra/ui";
import { signInAction, signUpAction, type AuthState } from "@/features/auth/actions";
import { LEGAL_LANG, LEGAL_NAMES } from "./legal/legal-names";

function FormError({ state }: { state: AuthState }) {
  return state?.error ? (
    <p role="alert" className="rounded-[var(--radius-control)] bg-danger-tint px-3 py-2 text-sm text-danger">
      {state.error}
    </p>
  ) : null;
}

const legal = "font-medium text-primary-text underline underline-offset-2";

/** `next` returns them there after confirming their email; an invite link (ADR 0012) skips the "I am…" choice. */
export function SignUpForm({ next = "/home" }: { next?: string }) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(signUpAction, undefined);
  const invited = next.startsWith("/invite/");
  return (
    <Card className="p-8">
      <h1 className="font-display text-2xl font-bold">{t("createTitle")}</h1>
      <p className="mt-1 text-sm text-muted">{invited ? t("invitedSubtitle") : t("createSubtitle")}</p>
      <form action={action} className="mt-6 flex flex-col gap-4" noValidate>
        <FormError state={state} />
        <input type="hidden" name="next" value={next} />
        {invited ? <input type="hidden" name="intent" value="owner" /> : <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-1.5 text-sm font-medium text-text">{t("iAm")}</legend>
          {[
            { value: "owner", title: t("owner"), body: t("ownerBody") },
            { value: "business", title: t("business"), body: t("businessBody") },
          ].map((o, i) => (
            <label key={o.value} className="flex cursor-pointer flex-col gap-0.5 rounded-[var(--radius-control)] border-2 border-border bg-surface p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
              <input type="radio" name="intent" value={o.value} defaultChecked={i === 0} className="sr-only" />
              <span className="font-bold text-ink">{o.title}</span>
              <span className="text-xs text-muted">{o.body}</span>
            </label>
          ))}
        </fieldset>}
        <FormField id="fullName" label={t("name")} error={state?.fields?.fullName}>
          {(p) => <Input {...p} name="fullName" autoComplete="name" required />}
        </FormField>
        <FormField id="email" label={t("email")} error={state?.fields?.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" required />}
        </FormField>
        <FormField id="password" label={t("password")} hint={t("passwordHint")} error={state?.fields?.password}>
          {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" required />}
        </FormField>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("creating") : t("create")}
        </Button>
        {/* The consent wording stays in English in every language, like the documents it refers to (ADR 0015). */}
        <p lang={LEGAL_LANG} className="text-center text-xs text-muted">
          By creating an account you agree to our{" "}
          <Link href="/terms" className={legal}>
            {LEGAL_NAMES.customerTerms}
          </Link>{" "}
          (or{" "}
          <Link href="/terms/business" className={legal}>
            {LEGAL_NAMES.businessTerms}
          </Link>{" "}
          for grooming businesses) and our{" "}
          <Link href="/privacy" className={legal}>
            {LEGAL_NAMES.privacy}
          </Link>
          .
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link href={next === "/home" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="font-medium text-primary-text hover:underline">
          {common("signIn")}
        </Link>
      </p>
    </Card>
  );
}

export function SignInForm({ next, linkError }: { next: string; linkError: boolean }) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(signInAction, linkError ? { error: t("errors.linkExpired") } : undefined);
  return (
    <Card className="p-8">
      <h1 className="font-display text-2xl font-bold">{t("welcomeBack")}</h1>
      <p className="mt-1 text-sm text-muted">{t("signInSubtitle")}</p>
      <form action={action} className="mt-6 flex flex-col gap-4" noValidate>
        <FormError state={state} />
        <input type="hidden" name="next" value={next} />
        <FormField id="email" label={t("email")} error={state?.fields?.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" required />}
        </FormField>
        <FormField id="password" label={t("password")} error={state?.fields?.password}>
          {(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}
        </FormField>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("signingIn") : common("signIn")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t("newHere")}{" "}
        <Link href={next === "/home" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`} className="font-medium text-primary-text hover:underline">
          {t("createAccountLink")}
        </Link>
      </p>
    </Card>
  );
}
