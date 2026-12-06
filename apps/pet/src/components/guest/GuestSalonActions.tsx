import { Heart, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@lyra/ui";
import { SignUpPrompt } from "./SignUpPrompt";

/** A salon's actions for a signed-out guest (ADR 0014): they look the same, and ask the guest to sign up first. */
export function GuestFavourite({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("guest.prompt");
  return (
    <SignUpPrompt next={`/me/salons/${slug}`} title={t("favouriteTitle")} body={t("favouriteBody", { name })} label={t("saveFavourite", { name })} className="relative z-10 grid size-11 place-items-center rounded-full bg-surface/80 text-ink transition-[background-color,transform] duration-200 hover:bg-surface active:scale-90">
      <Heart className="size-5" aria-hidden />
    </SignUpPrompt>
  );
}

export function GuestMessage({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("guest.prompt");
  return (
    <SignUpPrompt next={`/me/salons/${slug}`} title={t("messageTitle", { name })} body={t("messageBody")} label={t("messageTitle", { name })} className={buttonVariants({ variant: "secondary" })}>
      <MessageCircle className="size-4" aria-hidden /> {t("message")}
    </SignUpPrompt>
  );
}

export function GuestRequest({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("guest.prompt");
  return (
    <SignUpPrompt next={`/me/book?salon=${slug}`} title={t("requestTitle")} body={t("requestBody", { name })} className={buttonVariants()}>
      {t("requestGroom")}
    </SignUpPrompt>
  );
}
