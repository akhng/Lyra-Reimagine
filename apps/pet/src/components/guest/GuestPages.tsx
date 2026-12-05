import { CalendarHeart, Gift, MessageCircle, PawPrint } from "lucide-react";
import { GuestPreview } from "./GuestPreview";

/** Guest versions of the pet owner pages that hold personal data (ADR 0014). The examples are labelled and made up. */
export function GuestBook() {
  return (
    <GuestPreview
      title="Book a groom"
      description="Send a request; the salon confirms a time with one of their groomers."
      next="/me/book"
      mascot="coco"
      example={{ icon: PawPrint, title: "Full groom for Mochi", body: "Saturday morning · sent to the salon to confirm", tint: "bg-primary-tint" }}
      points={["Choose your pet, a salon and the services you'd like", "Pick a time that suits you, and the salon confirms it", "Pay online when booking, if the salon takes payments"]}
    />
  );
}

export function GuestBookings() {
  return (
    <GuestPreview
      title="Bookings"
      description="Your grooming requests and appointments, all in one place."
      next="/me/bookings"
      mascot="biscuit"
      example={{ icon: CalendarHeart, title: "Bath and tidy for Coco", body: "Confirmed · Thursday 10:00", tint: "bg-coral-tint" }}
      points={["See each request the moment a salon accepts it", "Keep every past groom as your pet's grooming history", "Change or cancel an appointment if your plans change"]}
    />
  );
}

export function GuestMessages() {
  return (
    <GuestPreview
      title="Messages"
      description="Chat with salons about your pets, before or after you book."
      next="/me/messages"
      mascot="mochi"
      example={{ icon: MessageCircle, title: "A grooming salon", body: "“See you Saturday! We'll text when Mochi is ready.”", tint: "bg-sky-tint" }}
      points={["Ask a salon a question before you book", "Get updates about your pet's appointment", "Keep every conversation private between you and the salon"]}
    />
  );
}

export function GuestRewards() {
  return (
    <GuestPreview
      title="Rewards"
      description="Earn points each time a groom is completed, plus a treat on your pet's birthday."
      next="/me/rewards"
      mascot="luna"
      example={{ icon: Gift, title: "120 points", body: "Enough for a free nail trim at your salon", tint: "bg-butter-tint" }}
      points={["Collect points at salons that run a loyalty program", "Unlock levels and milestone badges for your pets", "Swap points for rewards the salon offers"]}
    />
  );
}
