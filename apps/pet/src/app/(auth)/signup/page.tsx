import { safeNextPath } from "@lyra/platform/auth/safe-redirect";
import { SignUpForm } from "@/components/AuthForms";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("signUp");

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return <SignUpForm next={safeNextPath(sp.next)} />;
}
