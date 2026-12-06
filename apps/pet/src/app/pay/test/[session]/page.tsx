import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card } from "@lyra/ui";
import { serverEnv } from "@lyra/platform/env";
import { FakePayButton } from "@/components/payments/FakePayButton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("pay"))("testTitle") };
}

/** Stand-in for Stripe Checkout in automated tests only (PAYMENTS_PROVIDER=fake; never in production). */
export default async function FakeCheckoutPage({ params, searchParams }: { params: Promise<{ session: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ session }, sp] = await Promise.all([params, searchParams]);
  if (serverEnv().PAYMENTS_PROVIDER !== "fake" || process.env.VERCEL_ENV === "production" || !/^cs_test_[a-f0-9]+$/.test(session)) notFound();
  const t = await getTranslations("pay");
  const next = sp.next?.startsWith(serverEnv().APP_URL) ? sp.next : "/me/bookings";
  return (
    <main className="mx-auto max-w-md p-6">
      <Card>
        <h1 className="font-display text-2xl font-bold text-ink">{t("testHeading")}</h1>
        <p className="mt-2 text-sm text-muted">{t("testBody")}</p>
        <div className="mt-5">
          <FakePayButton session={session} next={next} />
        </div>
      </Card>
    </main>
  );
}
