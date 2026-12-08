import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/platform/src/database";
import { NED, OLIVIA, PAWS, adminClient, newUser, signedIn } from "./helpers";

/**
 * Payments (ADR 0004, ADR 0007): with Stripe connected, requests are drafts until paid
 * in full; the fee comes from the request amount and the salon's rate (none in its first
 * 3 months, then 5%), not the caller; paid
 * requests that end are refunded; only the server confirms payments; and
 * payment rows stay private.
 */
type Db = SupabaseClient<Database>;
const admin = adminClient();
const created: string[] = [];
let olivia: Db;
let ned: Db;
let owner: Db;
let ownerId = "";
let other: Db;
let pet = "";
let serviceId = "";
let pawsCreatedAt = "";
const monthsAgo = (n: number) => {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString();
};
const TZ = "Australia/Melbourne";
function melbourne(days: number, hhmm: string): string {
  const base = new Date(Date.now() + days * 86_400_000);
  let date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(base);
  if (new Date(`${date}T12:00:00Z`).getUTCDay() === 0) date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(base.getTime() + 86_400_000));
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  return new Date(guess - (Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`) - guess)).toISOString();
}
const submit = async (days: number) => {
  const r = await owner.rpc("submit_booking_request", { p_slug: "paws-test", p_owner_pet: pet, p_service_ids: [serviceId], p_preferred_start: melbourne(days, "10:00"), p_windows: [], p_notes: "" } as never);
  if (r.error) throw new Error(r.error.message);
  return r.data as unknown as string;
};
const reqStatus = async (id: string) => (await admin.from("booking_requests").select("status").eq("id", id).single()).data?.status;
const payment = async (id: string) => (await admin.from("payments").select("status, amount_cents, fee_cents, refund_reason").eq("request_id", id).order("created_at", { ascending: false }).limit(1).single()).data;

beforeAll(async () => {
  // The seeded salon was created moments ago, so it's in its free period; the 5% tests run as an
  // established salon (joined 4 months ago). Restored in afterAll.
  pawsCreatedAt = (await admin.from("businesses").select("created_at").eq("id", PAWS).single()).data?.created_at ?? new Date().toISOString();
  await admin.from("businesses").update({ created_at: monthsAgo(4) }).eq("id", PAWS);
  olivia = await signedIn(OLIVIA);
  ned = await signedIn(NED);
  const u = await newUser("pay-owner");
  created.push(u.id);
  ownerId = u.id;
  owner = await signedIn({ email: u.email, password: "a-strong-passphrase-42" });
  const o = await newUser("pay-other");
  created.push(o.id);
  other = await signedIn({ email: o.email, password: "a-strong-passphrase-42" });
  serviceId = (await admin.from("services").insert({ business_id: PAWS, name: "Pay Full groom", duration_minutes: 60, base_price_cents: 9500, bookable_online: true }).select("id").single()).data?.id ?? "";
  await admin.from("marketplace_profiles").upsert({ business_id: PAWS, listed: true });
  pet = (await owner.from("owner_pets").insert({ user_id: u.id, name: "Mochi", species: "cat" }).select("id").single()).data?.id ?? "";
});

afterAll(async () => {
  await admin.from("businesses").update({ created_at: pawsCreatedAt }).eq("id", PAWS);
  await admin.from("booking_requests").delete().eq("business_id", PAWS);
  await admin.from("payment_accounts").delete().eq("business_id", PAWS);
  await admin.from("marketplace_profiles").delete().eq("business_id", PAWS);
  await admin.from("services").delete().eq("id", serviceId);
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("without Stripe connected (ADR 0017)", () => {
  it("keeps the salon off the marketplace and refuses customer requests", async () => {
    const listings = (await other.rpc("marketplace_listings")).data as Array<{ slug: string }>;
    expect(listings.map((l) => l.slug)).not.toContain("paws-test");
    expect((await other.rpc("marketplace_listing", { p_slug: "paws-test" })).data).toBeNull();
    const r = await owner.rpc("submit_booking_request", { p_slug: "paws-test", p_owner_pet: pet, p_service_ids: [serviceId], p_preferred_start: melbourne(5, "10:00"), p_windows: [], p_notes: "" } as never);
    expect(r.error?.message).toBe("not_accepting");
    expect((await admin.from("booking_requests").select("id").eq("requester_id", ownerId)).data).toEqual([]);
  });

  it("drops a salon that turns payments off, and lists it again when they're back on", async () => {
    await admin.rpc("sync_payment_account", { p_business: PAWS, p_account: "acct_test123", p_charges: true, p_payouts: true, p_details: true });
    expect(((await other.rpc("marketplace_listings")).data as Array<{ slug: string }>).map((l) => l.slug)).toContain("paws-test");
    expect((await other.rpc("marketplace_listing", { p_slug: "paws-test" })).data).not.toBeNull();
    await admin.rpc("sync_payment_account", { p_business: PAWS, p_account: "acct_test123", p_charges: false, p_payouts: false, p_details: true });
    expect(((await other.rpc("marketplace_listings")).data as Array<{ slug: string }>).map((l) => l.slug)).not.toContain("paws-test");
    await admin.from("payment_accounts").delete().eq("business_id", PAWS);
  });
});

describe("with Stripe connected", () => {
  it("keeps a request as a draft until it's paid, then sends it to the salon", async () => {
    expect((await olivia.rpc("sync_payment_account", { p_business: PAWS, p_account: "acct_test123", p_charges: true, p_payouts: true, p_details: true })).error).not.toBeNull();
    await admin.rpc("sync_payment_account", { p_business: PAWS, p_account: "acct_test123", p_charges: true, p_payouts: true, p_details: true });
    const id = await submit(6);
    expect(await reqStatus(id)).toBe("draft");
    expect((await olivia.from("booking_requests").select("id").eq("id", id).eq("status", "awaiting_review")).data).toEqual([]);
    expect((await other.rpc("record_checkout", { p_request: id, p_session: "cs_test_x", p_fee_bps: 500 })).error?.message).toBe("not_found");
    expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_b", p_fee_bps: 900 })).error?.message).toBe("invalid_fee");
    expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_b", p_fee_bps: 500 })).error).toBeNull();
    expect(await payment(id)).toMatchObject({ status: "pending", amount_cents: 9500, fee_cents: 475 });
    // Only the server (service role) can confirm a payment.
    expect((await owner.rpc("mark_payment_paid", { p_session: "cs_test_b", p_intent: "pi_x" })).error).not.toBeNull();
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_b", p_intent: "pi_test_b" });
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_b", p_intent: "pi_test_b" });
    expect(await payment(id)).toMatchObject({ status: "paid" });
    expect(await reqStatus(id)).toBe("awaiting_review");
  });

  it("refunds a paid request that's declined, and lets unpaid drafts lapse", async () => {
    const id = await submit(7);
    await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_c", p_fee_bps: 500 });
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_c", p_intent: "pi_test_c" });
    await olivia.rpc("review_booking_request", { p_id: id, p_action: "reject", p_groomer: null, p_starts_at: null, p_reason: "Fully booked" } as never);
    expect(await payment(id)).toMatchObject({ status: "refund_due", refund_reason: "Declined by the salon" });
    // The decline email tells the customer they're being refunded.
    expect((await admin.from("email_outbox").select("data").eq("data->>requestId", id).single()).data?.data).toMatchObject({ refund: true, reason: "Fully booked" });
    const p = (await admin.from("payments").select("id").eq("request_id", id).single()).data?.id ?? "";
    await admin.rpc("mark_payment_refunded", { p_payment: p, p_refund: "re_test" });
    expect(await payment(id)).toMatchObject({ status: "refunded" });

    const draft = await submit(8);
    await admin.from("booking_requests").update({ created_at: new Date(Date.now() - 3 * 3_600_000).toISOString() }).eq("id", draft);
    await owner.rpc("tidy_booking_requests", { p_business: PAWS });
    expect(await reqStatus(draft)).toBe("expired");
  });

  it("refunds when the customer cancels a paid request, and keeps payments private", async () => {
    const id = await submit(9);
    await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_d", p_fee_bps: 500 });
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_d", p_intent: "pi_test_d" });
    expect((await owner.from("payments").select("status").eq("request_id", id).single()).data?.status).toBe("paid");
    expect((await other.from("payments").select("id").eq("request_id", id)).data).toEqual([]);
    expect((await ned.from("payments").select("id").eq("request_id", id)).data).toEqual([]);
    expect((await olivia.from("payments").select("status").eq("request_id", id).single()).data?.status).toBe("paid");
    expect((await owner.from("payments").update({ status: "refunded" }).eq("request_id", id)).error).not.toBeNull();
    await owner.rpc("cancel_booking_request", { p_id: id, p_reason: "" });
    expect(await payment(id)).toMatchObject({ status: "refund_due", refund_reason: "Cancelled" });
    expect((await ned.from("payment_accounts").select("business_id").eq("business_id", PAWS)).data).toEqual([]);
    void ownerId;
  });

  it("tells the booking page the salon takes payment, and refunds a duplicate payment of a superseded checkout", async () => {
    expect((await other.rpc("listing_pays_online", { p_slug: "paws-test" })).data).toBe(true);
    expect((await other.rpc("listing_pays_online", { p_slug: "no-such-salon" })).data).toBe(false);
    const id = await submit(10);
    await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_e1", p_fee_bps: 500 });
    // The customer abandons the first checkout and starts another; the first is superseded.
    await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_e2", p_fee_bps: 500 });
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_e2", p_intent: "pi_test_e2" });
    // Both get paid (two tabs): the second payment is refunded, the request stays with the salon.
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_e1", p_intent: "pi_test_e1" });
    const rows = (await admin.from("payments").select("stripe_checkout_session_id, status, refund_reason").eq("request_id", id).order("stripe_checkout_session_id")).data;
    expect(rows).toEqual([
      { stripe_checkout_session_id: "cs_test_e1", status: "refund_due", refund_reason: "Duplicate payment" },
      { stripe_checkout_session_id: "cs_test_e2", status: "paid", refund_reason: null },
    ]);
    expect(await reqStatus(id)).toBe("awaiting_review");
  });
});

describe("minimum service fee (ADR 0017)", () => {
  it("is 5% with a $1.50 minimum, never more than half the payment, and nothing in the free period", async () => {
    const fee = async (amount: number, bps: number) => (await owner.rpc("service_fee_cents", { p_amount: amount, p_bps: bps })).data;
    expect(await fee(9500, 500)).toBe(475);
    expect(await fee(3000, 500)).toBe(150);
    expect(await fee(2000, 500)).toBe(150);
    expect(await fee(250, 500)).toBe(125);
    expect(await fee(100, 500)).toBe(50);
    expect(await fee(2000, 0)).toBe(0);
  });

  it("records the minimum on a cheap booking", async () => {
    const cheap = (await admin.from("services").insert({ business_id: PAWS, name: "Pay Nail trim", duration_minutes: 15, base_price_cents: 2000, bookable_online: true }).select("id").single()).data?.id ?? "";
    try {
      const r = await owner.rpc("submit_booking_request", { p_slug: "paws-test", p_owner_pet: pet, p_service_ids: [cheap], p_preferred_start: melbourne(14, "10:00"), p_windows: [], p_notes: "" } as never);
      expect(r.error).toBeNull();
      const id = r.data as unknown as string;
      expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_min", p_fee_bps: 500 })).error).toBeNull();
      expect(await payment(id)).toMatchObject({ status: "pending", amount_cents: 2000, fee_cents: 150 });
      await admin.from("booking_requests").delete().eq("id", id);
    } finally {
      await admin.from("services").delete().eq("id", cheap);
    }
  });
});

describe("free first 3 months (ADR 0007)", () => {
  it("takes no fee from a salon in its first 3 months, and refuses the 5% rate then", async () => {
    await admin.from("businesses").update({ created_at: monthsAgo(1) }).eq("id", PAWS);
    try {
      expect((await admin.rpc("service_fee_bps", { p_business: PAWS })).data).toBe(0);
      const id = await submit(11);
      expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_f1", p_fee_bps: 500 })).error?.message).toBe("invalid_fee");
      expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_f1", p_fee_bps: 0 })).error).toBeNull();
      expect(await payment(id)).toMatchObject({ status: "pending", amount_cents: 9500, fee_cents: 0 });
    } finally {
      await admin.from("businesses").update({ created_at: monthsAgo(4) }).eq("id", PAWS);
    }
    // Once the 3 months are over, the standard 5% applies and a zero fee is refused.
    expect((await admin.rpc("service_fee_bps", { p_business: PAWS })).data).toBe(500);
    const id = await submit(12);
    expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_f2", p_fee_bps: 0 })).error?.message).toBe("invalid_fee");
  });

  it("counts calendar months, clamped to the end of a short month, and only the server can ask", async () => {
    await admin.from("businesses").update({ created_at: "2026-11-30T10:00:00Z" }).eq("id", PAWS);
    try {
      expect(Date.parse((await admin.rpc("fee_free_until", { p_business: PAWS })).data as unknown as string)).toBe(Date.parse("2027-02-28T10:00:00Z"));
    } finally {
      await admin.from("businesses").update({ created_at: monthsAgo(4) }).eq("id", PAWS);
    }
    // Customers and staff can't look up when a salon joined or choose a rate.
    expect((await owner.rpc("fee_free_until", { p_business: PAWS })).error).not.toBeNull();
    expect((await olivia.rpc("service_fee_bps", { p_business: PAWS })).error).not.toBeNull();
    // Members still can't change when their business was created.
    expect((await olivia.from("businesses").update({ created_at: new Date().toISOString() }).eq("id", PAWS)).error).not.toBeNull();
  });
});

describe("scheduled maintenance (ADR 0008)", () => {
  it("expires a paid request the salon ignored and makes its refund due, without anyone opening a page", async () => {
    const id = await submit(13);
    expect((await owner.rpc("record_checkout", { p_request: id, p_session: "cs_test_m1", p_fee_bps: 500 })).error).toBeNull();
    await admin.rpc("mark_payment_paid", { p_session: "cs_test_m1", p_intent: "pi_test_m1" });
    expect(await reqStatus(id)).toBe("awaiting_review");
    // The requested time passes and nobody from the salon logs in.
    await admin.from("booking_requests").update({ preferred_start: new Date(Date.now() - 3_600_000).toISOString() }).eq("id", id);

    expect((await admin.rpc("tidy_all_booking_requests")).error).toBeNull();
    expect(await reqStatus(id)).toBe("expired");
    expect(await payment(id)).toMatchObject({ status: "refund_due" });
  });

  it("can only be run by the server", async () => {
    expect((await owner.rpc("tidy_all_booking_requests")).error).not.toBeNull();
    expect((await olivia.rpc("tidy_all_booking_requests")).error).not.toBeNull();
    expect((await olivia.rpc("tidy_requests_internal", { p_business: PAWS, p_requester: null } as never)).error).not.toBeNull();
  });
});
