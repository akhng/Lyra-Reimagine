import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/platform/src/database";
import { NED, adminClient, newUser, signedIn } from "./helpers";

/**
 * Business closure (ADR 0011): an owner closes the business; upcoming bookings through Lyra Pet
 * are cancelled, refunded and the customers told (in the app and by email); salon-booked
 * appointments are cancelled; staff lose access; the listing and booking stop; the records stay.
 */
type Db = SupabaseClient<Database>;
const admin = adminClient();
const users: string[] = [];
const NAME = "Closing Time Grooming";
let biz = "";
let slug = "";
let owner: Db;
let groomer: Db;
let customer: Db & { uid?: string };
let customerId = "";
let groomerMember = "";
let ownerMember = "";
let location = "";
let service = "";
let pet = "";

const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

async function appointment(startsInHours: number, status: Database["public"]["Enums"]["appointment_status"], bizPet: string, cust: string) {
  const { data, error } = await admin.from("appointments").insert({
    business_id: biz, location_id: location, customer_id: cust, pet_id: bizPet, groomer_id: groomerMember,
    starts_at: hours(startsInHours), service_ends_at: hours(startsInHours + 1), ends_at: hours(startsInHours + 1), status, price_estimate_cents: 9000,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return data.id;
}

async function request(session: string, preferredInDays: number) {
  const r = await customer.rpc("submit_booking_request", { p_slug: slug, p_owner_pet: pet, p_service_ids: [service], p_preferred_start: hours(preferredInDays * 24), p_windows: [], p_notes: "" } as never);
  if (r.error) throw new Error(r.error.message);
  const id = r.data as unknown as string;
  const c = await customer.rpc("record_checkout", { p_request: id, p_session: session, p_fee_bps: 0 });
  if (c.error) throw new Error(c.error.message);
  await admin.rpc("mark_payment_paid", { p_session: session, p_intent: `pi_${session}` });
  return id;
}

beforeAll(async () => {
  const o = await newUser("close-owner");
  const g = await newUser("close-groomer");
  const c = await newUser("close-customer");
  users.push(o.id, g.id, c.id);
  slug = `closing-${Date.now() % 1e8}`;
  biz = (await admin.from("businesses").insert({ name: NAME, slug, created_by: o.id }).select("id").single()).data?.id ?? "";
  const members = (await admin.from("business_members").insert([{ business_id: biz, user_id: o.id, role: "owner", display_name: "Owen" }, { business_id: biz, user_id: g.id, role: "groomer", display_name: "Gus" }]).select("id, role")).data ?? [];
  ownerMember = members.find((m) => m.role === "owner")?.id ?? "";
  groomerMember = members.find((m) => m.role === "groomer")?.id ?? "";
  location = (await admin.from("locations").insert({ business_id: biz, name: "Studio" }).select("id").single()).data?.id ?? "";
  service = (await admin.from("services").insert({ business_id: biz, name: "Full groom", duration_minutes: 60, base_price_cents: 9000, bookable_online: true }).select("id").single()).data?.id ?? "";
  await admin.from("booking_policies").insert({ business_id: biz });
  await admin.from("marketplace_profiles").insert({ business_id: biz, listed: true });
  await admin.rpc("sync_payment_account", { p_business: biz, p_account: "acct_closing1", p_charges: true, p_payouts: true, p_details: true });
  owner = await signedIn(o);
  groomer = await signedIn(g);
  customer = await signedIn(c);
  pet = (await customer.from("owner_pets").insert({ user_id: c.id, name: "Pepper", species: "dog" }).select("id").single()).data?.id ?? "";
});

afterAll(async () => {
  await admin.from("businesses").delete().eq("id", biz);
  for (const id of users) await admin.auth.admin.deleteUser(id);
});

describe("closing a business", () => {
  it("only an owner can see the summary or close it, and only by typing the name", async () => {
    expect((await groomer.rpc("business_closure_summary", { p_business: biz })).error).not.toBeNull();
    expect((await groomer.rpc("close_business", { p_business: biz, p_confirm: NAME })).error).not.toBeNull();
    const ned = await signedIn(NED);
    expect((await ned.rpc("close_business", { p_business: biz, p_confirm: NAME })).error).not.toBeNull();
    expect((await owner.rpc("close_business", { p_business: biz, p_confirm: "Something else" })).error?.message).toContain("confirm_mismatch");
    expect((await admin.from("businesses").select("status").eq("id", biz).single()).data?.status).toBe("active");
  });

  it("cancels and refunds what's to come, tells customers, and keeps the records", async () => {
    const waiting = await request("cs_close_a", 5);
    const booked = await request("cs_close_b", 6);
    const bookedReq = (await admin.from("booking_requests").select("customer_id, pet_id").eq("id", booked).single()).data;
    customerId = bookedReq?.customer_id ?? "";
    const bookedAppt = await appointment(6 * 24, "confirmed", bookedReq?.pet_id ?? "", customerId);
    await admin.from("booking_requests").update({ status: "confirmed", appointment_id: bookedAppt }).eq("id", booked);
    // The salon's own customer, booked by phone, and a groom that already happened.
    const walkIn = (await admin.from("customers").insert({ business_id: biz, first_name: "Wendy", last_name: "Walker" }).select("id").single()).data?.id ?? "";
    await admin.from("customer_contacts").insert({ customer_id: walkIn, business_id: biz, mobile: "0400 000 111" });
    const walkInPet = (await admin.from("pets").insert({ business_id: biz, customer_id: walkIn, name: "Rex", species: "dog" }).select("id").single()).data?.id ?? "";
    const phoned = await appointment(48, "booked", walkInPet, walkIn);
    const past = await appointment(-48, "completed", walkInPet, walkIn);
    await admin.from("waitlist_entries").insert({ business_id: biz, customer_id: walkIn, pet_id: walkInPet, earliest_on: "2030-01-01", latest_on: "2030-01-31" });
    const conv = (await customer.rpc("start_conversation", { p_slug: slug })).data as unknown as string;

    const s = await owner.rpc("business_closure_summary", { p_business: biz });
    if (s.error) throw new Error(s.error.message);
    const summary = s.data;
    expect(summary).toMatchObject({ requests: 2, refunds: 2, refundCents: 18000, staff: 1, toClose: 0, unlinked: [expect.objectContaining({ customer: "Wendy Walker", pet: "Rex", phone: "0400 000 111" })] });

    expect((await owner.rpc("close_business", { p_business: biz, p_confirm: ` ${NAME.toLowerCase()} ` })).data).toBe(2);

    expect((await admin.from("businesses").select("status, closed_at").eq("id", biz).single()).data).toMatchObject({ status: "closed", closed_at: expect.any(String) });
    expect((await admin.from("marketplace_profiles").select("listed, accepting_requests").eq("business_id", biz).single()).data).toEqual({ listed: false, accepting_requests: false });
    for (const id of [waiting, booked]) {
      expect((await admin.from("booking_requests").select("status, decision_reason").eq("id", id).single()).data).toEqual({ status: "cancelled", decision_reason: "The salon has closed" });
      expect((await admin.from("payments").select("status").eq("request_id", id).single()).data?.status).toBe("refund_due");
    }
    expect((await admin.from("appointments").select("status").eq("id", bookedAppt).single()).data?.status).toBe("cancelled");
    expect((await admin.from("appointments").select("status").eq("id", phoned).single()).data?.status).toBe("cancelled");
    expect((await admin.from("appointments").select("status").eq("id", past).single()).data?.status).toBe("completed");
    expect((await admin.from("waitlist_entries").select("status").eq("business_id", biz)).data).toEqual([{ status: "cancelled" }]);
    // One closure message per request (not a generic cancellation), emailed with the refund note.
    const notes = (await admin.from("notifications").select("kind, data").eq("business_id", biz).eq("audience", "customer")).data ?? [];
    expect(notes.filter((n) => n.kind === "business_closed")).toHaveLength(2);
    expect(notes.filter((n) => n.kind === "request_cancelled_by_salon")).toHaveLength(0);
    const emails = (await admin.from("email_outbox").select("kind, data").eq("business_id", biz).eq("kind", "business_closed")).data ?? [];
    expect(emails).toHaveLength(2);
    expect(emails.every((e) => (e.data as { refund?: boolean }).refund === true)).toBe(true);

    // Staff are out; the owner still reads the records.
    expect((await admin.from("business_members").select("status").eq("id", groomerMember).single()).data?.status).toBe("suspended");
    expect((await admin.from("business_members").select("status").eq("id", ownerMember).single()).data?.status).toBe("active");
    expect((await groomer.from("appointments").select("id").eq("business_id", biz)).data).toEqual([]);
    expect((await owner.from("payments").select("id").eq("business_id", biz)).data).toHaveLength(2);
    expect((await owner.from("appointments").select("id").eq("business_id", biz)).data).toHaveLength(3);

    // Customers can't book, list or message it any more; their history stays.
    expect((await customer.rpc("marketplace_listing", { p_slug: slug })).data).toBeNull();
    expect((await customer.rpc("submit_booking_request", { p_slug: slug, p_owner_pet: pet, p_service_ids: [service], p_preferred_start: hours(72), p_windows: [], p_notes: "" } as never)).error?.message).toContain("not_found");
    expect((await customer.rpc("send_chat_message", { p_conversation: conv, p_body: "Hello?" })).error?.message).toContain("business_closed");
    expect((await customer.from("booking_requests").select("id").eq("business_id", biz)).data).toHaveLength(2);

    // Closed is final in the app.
    expect((await owner.rpc("close_business", { p_business: biz, p_confirm: NAME })).error?.message).toContain("not_active");
    expect((await owner.from("businesses").update({ status: "active" } as never).eq("id", biz)).error).not.toBeNull();
  });

  it("lets the owner delete their account once the business is closed", async () => {
    expect((await owner.rpc("account_deletion_summary")).data).toMatchObject({ soleOwnerOf: [] });
  });

  it("keeps the internal helpers away from clients", async () => {
    expect((await owner.rpc("closing_requests" as never, { p_business: biz } as never)).error).not.toBeNull();
    expect((await owner.rpc("closing_unlinked_appointments" as never, { p_business: biz } as never)).error).not.toBeNull();
  });
});
