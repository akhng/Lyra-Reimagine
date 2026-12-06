import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@lyra/platform/auth/session";
import { Brand } from "@/components/Brand";
import { OnboardingForm } from "@/components/OnboardingForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.titles"))("onboarding") };
}

export default async function Onboarding() {
  await requireUser();
  return (
    <div className="min-h-dvh px-4 py-6">
      <header className="mx-auto max-w-xl">
        <Brand href="/home" />
      </header>
      <main id="main" className="mx-auto mt-8 max-w-xl">
        <OnboardingForm />
      </main>
    </div>
  );
}
