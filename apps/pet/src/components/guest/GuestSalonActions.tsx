import { Heart, MessageCircle } from "lucide-react";
import { buttonVariants } from "@lyra/ui";
import { SignUpPrompt } from "./SignUpPrompt";

/** A salon's actions for a signed-out guest (ADR 0014): they look the same, and ask the guest to sign up first. */
export function GuestFavourite({ slug, name }: { slug: string; name: string }) {
  return (
    <SignUpPrompt next={`/me/salons/${slug}`} title="Save your favourite salons" body={`Create a free account to keep ${name} handy, and book with them in a few taps.`} label={`Save ${name} to favourites`} className="relative z-10 grid size-11 place-items-center rounded-full bg-surface/80 text-ink transition-[background-color,transform] duration-200 hover:bg-surface active:scale-90">
      <Heart className="size-5" aria-hidden />
    </SignUpPrompt>
  );
}

export function GuestMessage({ slug, name }: { slug: string; name: string }) {
  return (
    <SignUpPrompt next={`/me/salons/${slug}`} title={`Message ${name}`} body="Create a free account to chat privately with the salon, so they can reply to you." label={`Message ${name}`} className={buttonVariants({ variant: "secondary" })}>
      <MessageCircle className="size-4" aria-hidden /> Message
    </SignUpPrompt>
  );
}

export function GuestRequest({ slug, name }: { slug: string; name: string }) {
  return (
    <SignUpPrompt next={`/me/book?salon=${slug}`} title="Book your first groom" body={`Create a free account and add your pet, then send ${name} a request. It only takes a minute.`} className={buttonVariants()}>
      Request a groom
    </SignUpPrompt>
  );
}
