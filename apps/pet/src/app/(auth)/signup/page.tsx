import type { Metadata } from "next";
import { safeNextPath } from "@lyra/platform/auth/safe-redirect";
import { SignUpForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return <SignUpForm next={safeNextPath(sp.next)} />;
}
