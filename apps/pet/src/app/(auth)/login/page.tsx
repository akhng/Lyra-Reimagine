import { safeNextPath } from "@lyra/platform/auth/safe-redirect";
import { SignInForm } from "@/components/AuthForms";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("signIn");

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return <SignInForm next={safeNextPath(sp.next)} linkError={sp.error === "link"} />;
}
