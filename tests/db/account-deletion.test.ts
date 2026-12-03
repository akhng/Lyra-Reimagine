import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/platform/src/database";
import { NED, OLIVIA, PAWS, adminClient, anonClient, newUser, signedIn } from "./helpers";

/**
 * Account deletion (ADR 0009): the person's own data goes; booking requests, payments and staff
 * memberships stay with the salon, unlinked; requests the customer could still cancel are
 * cancelled (and refunded); bookings inside the cancellation window stay; a salon's only owner is
 * told they can't delete yet.
 */
type Db = SupabaseClient<Database>;
const admin = adminClient();
const created: string[] = [];
let olivia: Db;
let serviceId = "";
let ownerMember = "";
let oldCancellationHours: number | null = null;

const TZ = "Australia/Melbourne";
function melbourne(days: number, hhmm: string): string {
  const base = new Date(Date.now() + days * 86_400_000);
  let date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(base);
  if (new Date(`${date}T12:00:00Z`).getUTCDay() === 0) date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(base.getTime() + 86_400_000));
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  return new Date(guess - (Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`) - guess)).toISOString();
}

async function customer(prefix: string) {
  const u = await newUser(prefix);
  created.push(u.id);
  const db = await signedIn(u);
  const pet = (await db.from("owner_pets").insert({ user_id: u.id, name: "Biscuit", species: "dog" }).select("id").single()).data?.id ?? "";
  return { ...u, db, pet };
}

async function paidRequest(c: { db: Db; pet: string }, days: number, hhmm: string, session: string) {
  const r = await c.db.rpc("submit_booking_request", { p_slug: "paws-test", p_owner_pet: c.pet, p_service_ids: [serviceId], p_preferred_start: melbourne(days, hhmm), p_windows: [], p_notes: "" } as never);
  if (r.error) throw new Error(r.error.message);
  const id = r.data as unknown as string;
  const bps = (await admin.rpc("service_fee_bps", { p_business: PAWS })).data ?? 0;
  const checkout = await c.db.rpc("record_checkout", { p_request: id, p_session: session, p_fee_bps: bps });
  if (checkout.error) throw new Error(checkout.error.message);
  await admin.rpc("mark_payment_paid", { p_session: session, p_intent: `pi_${session}` });
  return id;
}

const request = async (id: string) => (await admin.from("booking_requests").select("status, requester_id, customer_id, appointment_id").eq("id", id).single()).data;
const payment = async (id: string) => (await admin.from("payments").select("status").eq("request_id", id).single()).data?.status;

beforeAll(async () => {
  olivia = await signedIn(OLIVIA);
  ownerMember = (await admin.from("business_members").select("id").eq("business_id", PAWS).eq("user_id", OLIVIA.id).single()).data?.id ?? "";
  serviceId = (await admin.from("services").insert({ business_id: PAWS, name: "Deletion groom", duration_minutes: 60, base_price_cents: 8000, bookable_online: true }).select("id").single()).data?.id ?? "";
  await admin.from("marketplace_profiles").upsert({ business_id: PAWS, listed: true });
  await admin.rpc("sync_payment_account", { p_business: PAWS, p_account: "acct_deletion1", p_charges: true, p_payouts: true, p_details: true });
  oldCancellationHours = (await admin.from("booking_policies").select("cancellation_hours").eq("business_id", PAWS).single()).data?.cancellation_hours ?? null;
});

afterAll(async () => {
  await admin.from("booking_policies").update({ cancellation_hours: oldCancellationHours }).eq("business_id", PAWS);
  await admin.from("booking_requests").delete().eq("business_id", PAWS);
  await admin.from("appointments").delete().eq("business_id", PAWS);
  await admin.from("business_members").delete().eq("business_id", PAWS).is("user_id", null);
  await admin.from("payment_accounts").delete().eq("business_id", PAWS);
  await admin.from("marketplace_profiles").delete().eq("business_id", PAWS);
  await admin.from("chat_conversations").delete().eq("business_id", PAWS);
  await admin.from("services").delete().eq("id", serviceId);
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("deleting a customer's account", () => {
  it("removes their own data, cancels and refunds what they could cancel, and keeps the salon's records", async () => {
    const c = await customer("delete-me");
    const pending = await paidRequest(c, 9, "10:00", "cs_del_a");
    const done = await paidRequest(c, 10, "10:00", "cs_del_b");
    await admin.from("booking_requests").update({ status: "completed" }).eq("id", done);
    await admin.from("favourite_businesses").insert({ user_id: c.id, business_id: PAWS });
    const conv = (await c.db.rpc("start_conversation", { p_slug: "paws-test" })).data as unknown as string;
    expect(conv).toBeTruthy();

    const summary = (await c.db.rpc("account_deletion_summary")).data;
    expect(summary).toMatchObject({ soleOwnerOf: [], staffOf: 0, cancels: 1, staying: [] });

    expect((await admin.auth.admin.deleteUser(c.id)).error).toBeNull();

    expect(await request(pending)).toMatchObject({ status: "cancelled", requester_id: null });
    expect(await payment(pending)).toBe("refund_due");
    expect(await request(done)).toMatchObject({ status: "completed", requester_id: null });
    expect(await payment(done)).toBe("paid");
    // The salon still sees both, and keeps its own customer record, unlinked from the account.
    expect((await olivia.from("booking_requests").select("id").in("id", [pending, done])).data).toHaveLength(2);
    const customerId = (await request(done))?.customer_id ?? "";
    expect((await admin.from("customers").select("account_user_id").eq("id", customerId).single()).data).toEqual({ account_user_id: null });
    // Their own data is gone.
    expect((await admin.from("owner_pets").select("id").eq("user_id", c.id)).data).toEqual([]);
    expect((await admin.from("favourite_businesses").select("business_id").eq("user_id", c.id)).data).toEqual([]);
    expect((await admin.from("chat_conversations").select("id").eq("id", conv)).data).toEqual([]);
    expect((await admin.from("profiles").select("id").eq("id", c.id)).data).toEqual([]);
  });

  it("leaves bookings inside the salon's cancellation window booked", async () => {
    await admin.from("booking_policies").update({ cancellation_hours: 24 * 7 }).eq("business_id", PAWS);
    const c = await customer("delete-booked");
    const id = await paidRequest(c, 2, "14:00", "cs_del_c");
    const confirmed = await olivia.rpc("review_booking_request", { p_id: id, p_action: "confirm", p_groomer: ownerMember, p_starts_at: melbourne(2, "14:00"), p_reason: "" } as never);
    expect(confirmed.error).toBeNull();

    const summary = (await c.db.rpc("account_deletion_summary")).data as { cancels: number; staying: Array<{ salon: string }> };
    expect(summary.cancels).toBe(0);
    expect(summary.staying).toEqual([expect.objectContaining({ salon: "Paws Test Salon", timezone: TZ })]);

    await admin.auth.admin.deleteUser(c.id);
    const after = await request(id);
    expect(after).toMatchObject({ status: "confirmed", requester_id: null });
    expect((await admin.from("appointments").select("status").eq("id", after?.appointment_id ?? "").single()).data?.status).toBe("confirmed");
    expect(await payment(id)).toBe("paid");
  });
});

describe("deleting a staff member's account", () => {
  it("keeps the appointments they worked and suspends the membership", async () => {
    await admin.from("booking_policies").update({ cancellation_hours: 24 * 7 }).eq("business_id", PAWS);
    const staff = await newUser("delete-staff");
    created.push(staff.id);
    const member = (await admin.from("business_members").insert({ business_id: PAWS, user_id: staff.id, role: "groomer", display_name: "Former Groomer" }).select("id").single()).data?.id ?? "";
    const staffDb = await signedIn(staff);
    expect((await staffDb.rpc("account_deletion_summary")).data).toMatchObject({ soleOwnerOf: [], staffOf: 1 });

    const c = await customer("delete-staff-customer");
    const id = await paidRequest(c, 3, "15:00", "cs_del_d");
    await olivia.rpc("review_booking_request", { p_id: id, p_action: "confirm", p_groomer: ownerMember, p_starts_at: melbourne(3, "15:00"), p_reason: "" } as never);
    const appointment = (await request(id))?.appointment_id ?? "";
    await admin.from("appointments").update({ groomer_id: member }).eq("id", appointment);

    // Used to fail: the appointment refers to the membership.
    expect((await admin.auth.admin.deleteUser(staff.id)).error).toBeNull();
    expect((await admin.from("business_members").select("user_id, status, display_name").eq("id", member).single()).data).toEqual({ user_id: null, status: "suspended", display_name: "Former Groomer" });
    expect((await admin.from("appointments").select("groomer_id").eq("id", appointment).single()).data?.groomer_id).toBe(member);
  });
});

describe("who can see and run what", () => {
  it("tells a salon's only owner, and answers only about the caller", async () => {
    expect((await olivia.rpc("account_deletion_summary")).data).toMatchObject({ soleOwnerOf: ["Paws Test Salon"] });
    const ned = await signedIn(NED);
    expect((await ned.rpc("account_deletion_summary")).data).toMatchObject({ soleOwnerOf: ["Neat Coat Test Grooming"] });
    expect((await anonClient().rpc("account_deletion_summary")).error).not.toBeNull();
  });

  it("keeps the internal helpers away from clients", async () => {
    expect((await olivia.rpc("sole_owner_businesses" as never, { p_user: NED.id } as never)).error).not.toBeNull();
    expect((await olivia.rpc("customer_can_cancel" as never, { p_request: "00000000-0000-4000-8000-000000000000" } as never)).error).not.toBeNull();
    expect((await admin.rpc("before_account_deleted" as never)).error).not.toBeNull();
  });
});
