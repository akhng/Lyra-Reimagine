import { CalendarHeart, Gift, MessageCircle, PawPrint, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MascotName } from "../mascots/Mascot";
import { GuestPreview } from "./GuestPreview";

type Page = "book" | "bookings" | "messages" | "rewards";
const PAGES: Record<Page, { next: string; mascot: MascotName; icon: LucideIcon; tint: string }> = {
  book: { next: "/me/book", mascot: "coco", icon: PawPrint, tint: "bg-primary-tint" },
  bookings: { next: "/me/bookings", mascot: "biscuit", icon: CalendarHeart, tint: "bg-coral-tint" },
  messages: { next: "/me/messages", mascot: "mochi", icon: MessageCircle, tint: "bg-sky-tint" },
  rewards: { next: "/me/rewards", mascot: "luna", icon: Gift, tint: "bg-butter-tint" },
};

/** Guest versions of the pet owner pages that hold personal data (ADR 0014). The examples are labelled and made up. */
function Guest({ page }: { page: Page }) {
  const t = useTranslations(`guest.preview.${page}`);
  const p = PAGES[page];
  return (
    <GuestPreview
      title={t("title")}
      description={t("description")}
      next={p.next}
      mascot={p.mascot}
      example={{ icon: p.icon, title: t("exampleTitle"), body: t("exampleBody"), tint: p.tint }}
      points={[t("p1"), t("p2"), t("p3")]}
    />
  );
}

export const GuestBook = () => <Guest page="book" />;
export const GuestBookings = () => <Guest page="bookings" />;
export const GuestMessages = () => <Guest page="messages" />;
export const GuestRewards = () => <Guest page="rewards" />;
