import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@lyra/ui";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { Mascot } from "@/components/mascots/Mascot";

export const metadata: Metadata = { title: "Account deleted" };

/** Where account deletion lands (ADR 0009). Public: the session is gone by now. */
export default function AccountDeleted() {
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
        <Mascot name="biscuit" pose="wave" mood="sleepy" className="w-32" />
        <h1 className="font-display text-3xl font-bold text-ink">Your account has been deleted</h1>
        <p className="text-muted">Thanks for spending time with us. Any refunds for cancelled bookings are on their way to your card.</p>
        <Link href="/" className={buttonVariants({ variant: "secondary" })}>
          Back to Lyra Pet
        </Link>
      </main>
      <footer className="border-t border-border py-4">
        <LegalLinks className="mx-auto max-w-md px-4 text-sm text-muted" />
      </footer>
    </div>
  );
}
