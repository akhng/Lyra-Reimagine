import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/platform/src/database";

export const OLIVIA = { id: "aaaaaaaa-0000-4000-8000-000000000001", email: "olivia@example.test", password: "password-123" };
export const NED = { id: "bbbbbbbb-0000-4000-8000-000000000002", email: "ned@example.test", password: "password-123" };
export const PAWS = "a0000000-0000-4000-8000-000000000001";
export const NEAT = "b0000000-0000-4000-8000-000000000002";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const adminClient = () => createClient<Database>(url(), process.env.SUPABASE_SERVICE_ROLE_KEY ?? "", { auth: { persistSession: false } });
export const anonClient = () => createClient<Database>(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", { auth: { persistSession: false } });

export async function signedIn(user: { email: string; password: string }): Promise<SupabaseClient<Database>> {
  const db = anonClient();
  const { error } = await db.auth.signInWithPassword(user);
  if (error) throw new Error(`sign-in failed for ${user.email}: ${error.message}`);
  return db;
}

/** A fresh, confirmed user (deleted by the caller). */
export async function newUser(prefix: string) {
  const email = `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e5)}@example.test`;
  const password = "a-strong-passphrase-42";
  const { data, error } = await adminClient().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Test Person" } });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  return { id: data.user.id, email, password };
}

/**
 * Marketplace bookings are paid through Stripe (ADR 0017): gives a business a
 * test payment account that takes cards, so it's listed and accepts requests.
 */
export async function enablePayments(business: string) {
  const { error } = await adminClient().rpc("sync_payment_account", { p_business: business, p_account: `acct_test${business.slice(0, 8)}`, p_charges: true, p_payouts: true, p_details: true });
  if (error) throw new Error(`enablePayments failed: ${error.message}`);
}

export async function disablePayments(business: string) {
  await adminClient().from("payment_accounts").delete().eq("business_id", business);
}

/** Pays a draft request as Stripe would (test only): records a checkout and confirms it, which sends the request to the salon. */
export async function payRequest(requestId: string) {
  const admin = adminClient();
  const { data: r } = await admin.from("booking_requests").select("business_id, customer_id, estimate_cents").eq("id", requestId).single();
  const { data: a } = await admin.from("payment_accounts").select("stripe_account_id").eq("business_id", r?.business_id ?? "").single();
  if (!r || !a) throw new Error("payRequest: request or payment account missing");
  const session = `cs_test_${requestId.replaceAll("-", "")}`;
  const ins = await admin.from("payments").insert({ business_id: r.business_id, request_id: requestId, customer_id: r.customer_id, amount_cents: r.estimate_cents ?? 0, fee_cents: 0, stripe_account_id: a.stripe_account_id, stripe_checkout_session_id: session });
  if (ins.error) throw new Error(`payRequest insert failed: ${ins.error.message}`);
  const paid = await admin.rpc("mark_payment_paid", { p_session: session, p_intent: `pi_test_${requestId.slice(0, 8)}` });
  if (paid.error) throw new Error(`payRequest failed: ${paid.error.message}`);
}
