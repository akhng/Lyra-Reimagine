/**
 * Which message to show for a Supabase Auth error (keys into `auth.errors`).
 * Only a genuine wrong email/password says so; configuration, network and
 * rate-limit problems get their own wording so they aren't mistaken for a typo.
 */
export type AuthErrorLike = { code?: string; status?: number; message: string };
export type SignInError = "notConfirmed" | "badCredentials" | "tooMany" | "signInFailed";
export type SignUpError = "weakPassword" | "tooManyEmails" | "signUpFailed";

export function signInMessage(e: AuthErrorLike): SignInError {
  if (e.code === "email_not_confirmed" || /not confirmed/i.test(e.message)) return "notConfirmed";
  if (e.code === "invalid_credentials" || /invalid login credentials/i.test(e.message)) return "badCredentials";
  if (e.status === 429 || e.code === "over_request_rate_limit") return "tooMany";
  return "signInFailed";
}

export function signUpMessage(e: AuthErrorLike): SignUpError | null {
  // Same response whether or not the address is already registered (no account enumeration).
  if (e.code === "user_already_exists" || /already registered/i.test(e.message)) return null;
  if (e.code === "weak_password") return "weakPassword";
  if (e.status === 429 || e.code === "over_email_send_rate_limit") return "tooManyEmails";
  return "signUpFailed";
}
