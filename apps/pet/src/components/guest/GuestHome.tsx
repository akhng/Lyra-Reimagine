import { CalendarHeart, Gift, MessageCircle, PawPrint, Plus, Store, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Badge, buttonVariants } from "@lyra/ui";
import { Mascot } from "../mascots/Mascot";
import { authHref } from "./auth-href";
import { SignUpPrompt } from "./SignUpPrompt";

const TILES: Array<{ title: string; body: string; href: string; icon: LucideIcon; tint: string }> = [
  { title: "Browse salons", body: "See services and prices from grooming salons on Lyra Pet.", href: "/me/salons", icon: Store, tint: "bg-butter-tint" },
  { title: "Book a grooming appointment", body: "Choose a pet, a salon and a time that suits you.", href: "/me/book", icon: PawPrint, tint: "bg-primary-tint" },
  { title: "Bookings", body: "Follow every request and appointment as the salon replies.", href: "/me/bookings", icon: CalendarHeart, tint: "bg-coral-tint" },
  { title: "Messages", body: "Chat privately with the salons you use.", href: "/me/messages", icon: MessageCircle, tint: "bg-sky-tint" },
  { title: "Loyalty rewards", body: "Earn points every time a groom is completed.", href: "/me/rewards", icon: Gift, tint: "bg-mint-tint" },
];

/** The pet owner home for a signed-out guest (ADR 0014): what the app does, and where to look first. */
export function GuestHome() {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="welcome" className="relative overflow-hidden rounded-[32px] bg-glow p-6 sm:p-8">
        <div className="relative z-10 max-w-xl">
          <h1 id="welcome" className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Welcome to Lyra Pet!
          </h1>
          <p className="mt-2 text-lg font-semibold text-ink/80">Have a look around. Create a free account when you&apos;re ready to book a groom.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/me/salons" className={buttonVariants()}>
              Browse salons
            </Link>
            <Link href={authHref("signup", "/me")} className={buttonVariants({ variant: "secondary" })}>
              Create a free account
            </Link>
          </div>
        </div>
        <Mascot name="coco" mood="excited" pose="wave" className="absolute -right-2 -bottom-6 hidden w-40 sm:block" />
      </section>

      <section aria-labelledby="pets" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pets" className="font-display text-2xl font-semibold text-ink">
            My pets
          </h2>
          <SignUpPrompt next="/me/pets/new" title="Add your pet" body="Create a free account to save your pet's profile, with a photo, breed and care notes for the salon." className={buttonVariants({ variant: "secondary", size: "sm" })}>
            <Plus aria-hidden /> Add a pet
          </SignUpPrompt>
        </div>
        <div className="relative flex max-w-sm items-center gap-4 overflow-hidden rounded-[var(--radius-card)] bg-mint-tint p-5 shadow-[var(--shadow-card)]">
          <Mascot name="mochi" mood="happy" className="w-20 shrink-0" />
          <span className="min-w-0">
            <Badge>Example</Badge>
            <span className="mt-1 block font-display text-xl font-semibold text-ink">Mochi</span>
            <span className="block text-sm text-ink/80">British Shorthair · Next groom booked</span>
          </span>
        </div>
        <p className="text-sm text-muted">Your pets appear here with their photo, breed, care notes and grooming history.</p>
      </section>

      <section aria-labelledby="todo" className="flex flex-col gap-4">
        <h2 id="todo" className="font-display text-2xl font-semibold text-ink">
          Things to explore
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {TILES.map((t) => (
            <li key={t.title}>
              <Link href={t.href} className={`lift flex h-full items-start gap-4 rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] ${t.tint}`}>
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface/80 text-ink">
                  <t.icon className="size-6" aria-hidden />
                </span>
                <span>
                  <span className="block font-display text-lg font-semibold text-ink">{t.title}</span>
                  <span className="block text-sm text-ink/80">{t.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
