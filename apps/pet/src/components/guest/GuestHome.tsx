import { CalendarHeart, Gift, MessageCircle, PawPrint, Plus, Store, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge, buttonVariants } from "@lyra/ui";
import { Mascot } from "../mascots/Mascot";
import { authHref } from "./auth-href";
import { SignUpPrompt } from "./SignUpPrompt";

const TILES: Array<{ key: "Salons" | "Book" | "Bookings" | "Messages" | "Rewards"; href: string; icon: LucideIcon; tint: string }> = [
  { key: "Salons", href: "/me/salons", icon: Store, tint: "bg-butter-tint" },
  { key: "Book", href: "/me/book", icon: PawPrint, tint: "bg-primary-tint" },
  { key: "Bookings", href: "/me/bookings", icon: CalendarHeart, tint: "bg-coral-tint" },
  { key: "Messages", href: "/me/messages", icon: MessageCircle, tint: "bg-sky-tint" },
  { key: "Rewards", href: "/me/rewards", icon: Gift, tint: "bg-mint-tint" },
];

/** The pet owner home for a signed-out guest (ADR 0014): what the app does, and where to look first. */
export function GuestHome() {
  const t = useTranslations("guest.home");
  const common = useTranslations("common");
  const prompt = useTranslations("guest.prompt");
  const title = (k: (typeof TILES)[number]["key"]) => (k === "Salons" ? common("browseSalons") : t(`tile${k}Title`));
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="welcome" className="relative overflow-hidden rounded-[32px] bg-glow p-6 sm:p-8">
        <div className="relative z-10 max-w-xl">
          <h1 id="welcome" className="font-display text-3xl font-bold text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 text-lg font-semibold text-ink/80">{t("body")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/me/salons" className={buttonVariants()}>
              {common("browseSalons")}
            </Link>
            <Link href={authHref("signup", "/me")} className={buttonVariants({ variant: "secondary" })}>
              {common("createFreeAccount")}
            </Link>
          </div>
        </div>
        <Mascot name="coco" mood="excited" pose="wave" className="absolute -right-2 -bottom-6 hidden w-40 sm:block" />
      </section>

      <section aria-labelledby="pets" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pets" className="font-display text-2xl font-semibold text-ink">
            {t("myPets")}
          </h2>
          <SignUpPrompt next="/me/pets/new" title={prompt("addPetTitle")} body={prompt("addPetBody")} className={buttonVariants({ variant: "secondary", size: "sm" })}>
            <Plus aria-hidden /> {t("addPet")}
          </SignUpPrompt>
        </div>
        <div className="relative flex max-w-sm items-center gap-4 overflow-hidden rounded-[var(--radius-card)] bg-mint-tint p-5 shadow-[var(--shadow-card)]">
          <Mascot name="mochi" mood="happy" className="w-20 shrink-0" />
          <span className="min-w-0">
            <Badge>{common("example")}</Badge>
            <span className="mt-1 block font-display text-xl font-semibold text-ink">Mochi</span>
            <span className="block text-sm text-ink/80">{t("examplePetBreed")}</span>
          </span>
        </div>
        <p className="text-sm text-muted">{t("petsExplain")}</p>
      </section>

      <section aria-labelledby="todo" className="flex flex-col gap-4">
        <h2 id="todo" className="font-display text-2xl font-semibold text-ink">
          {t("explore")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {TILES.map((tile) => (
            <li key={tile.key}>
              <Link href={tile.href} className={`lift flex h-full items-start gap-4 rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] ${tile.tint}`}>
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface/80 text-ink">
                  <tile.icon className="size-6" aria-hidden />
                </span>
                <span>
                  <span className="block font-display text-lg font-semibold text-ink">{title(tile.key)}</span>
                  <span className="block text-sm text-ink/80">{t(`tile${tile.key}`)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
