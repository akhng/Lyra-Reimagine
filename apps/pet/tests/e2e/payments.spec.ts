import { expect, test } from "@playwright/test";
import { admin, navigate, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/**
 * Payments (ADR 0004) with the test-only payment provider: the owner connects
 * Stripe; a new salon sees its free first 3 months (ADR 0007); once established,
 * a pet owner pays in full when booking; the salon sees it paid and the
 * statement shows the 5% fee; declining refunds the customer.
 */
const PASSWORD = "a-strong-passphrase-42";
const TZ = "Australia/Melbourne";
const localDate = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(Date.now() + days * 86_400_000));

test("a pet owner pays at booking; declining refunds them", async ({ page }, info) => {
  test.setTimeout(150_000);
  const db = admin();
  const project = info.project.name;
  const ownerEmail = uniqueEmail("pay-owner", project);
  const customerEmail = uniqueEmail("pay-customer", project);
  const owner = (await db.auth.admin.createUser({ email: ownerEmail, password: PASSWORD, email_confirm: true, user_metadata: { intent: "business" } })).data.user?.id ?? "";
  const customer = (await db.auth.admin.createUser({ email: customerEmail, password: PASSWORD, email_confirm: true, user_metadata: { display_name: "Pat" } })).data.user?.id ?? "";
  const slug = uniqueSlug("pay", project);
  const name = `Paid Test Salon ${project}`;
  const biz = (await db.from("businesses").insert({ name, slug, timezone: TZ, created_by: owner }).select("id").single()).data?.id ?? "";
  try {
    const member = (await db.from("business_members").insert({ business_id: biz, user_id: owner, role: "owner", display_name: "Olive" }).select("id").single()).data?.id ?? "";
    const location = (await db.from("locations").insert({ business_id: biz, name: "Studio", timezone: TZ, suburb: "Fitzroy" }).select("id").single()).data?.id ?? "";
    const days = [1, 2, 3, 4, 5, 6, 7];
    await db.from("location_hours").insert(days.map((weekday) => ({ business_id: biz, location_id: location, weekday, opens: "08:00", closes: "18:00" })));
    await db.from("staff_hours").insert(days.map((weekday) => ({ business_id: biz, member_id: member, location_id: location, weekday, starts: "08:00", ends: "18:00" })));
    await db.from("services").insert({ business_id: biz, name: "Full groom", duration_minutes: 90, base_price_cents: 9500, bookable_online: true });
    await db.from("marketplace_profiles").upsert({ business_id: biz, listed: true, headline: "Paid at booking" });
    const pet = (await db.from("owner_pets").insert({ user_id: customer, name: "Biscuit", species: "dog", size: "small" }).select("id").single()).data?.id ?? "";

    // The owner opens Manage Payments from the main menu (it's no longer under Settings)
    // and connects Stripe (the test provider returns straight from onboarding).
    await signIn(page, ownerEmail, PASSWORD);
    await page.goto(`/b/${slug}/settings`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Payments" })).toHaveCount(0);
    await navigate(page, "Manage Payments");
    await expect(page).toHaveURL(new RegExp(`/b/${slug}/payments$`));
    await expect(main.getByRole("heading", { name: "Manage Payments", level: 1 })).toBeVisible();
    await expect(main.getByText("Not connected")).toBeVisible();
    // Until it can take card payments, the salon isn't on the marketplace (ADR 0017).
    await expect(main.getByText("Pet owners can find and book your salon on Lyra Pet once you can take card payments.")).toBeVisible();
    // A salon that has just joined pays no service fee for its first 3 months.
    await expect(main.getByText(/No service fee until .+: your first 3 months on Lyra Pet are free\./)).toBeVisible();
    await expect(main.getByText(/After that, a service fee of 5% \(GST included, at least \$1\.50\)/)).toBeVisible();
    await noSeriousViolations(page);
    // The rest of this test is an established salon (joined 4 months ago): the standard 5% applies.
    const joined = new Date();
    joined.setUTCMonth(joined.getUTCMonth() - 4);
    await db.from("businesses").update({ created_at: joined.toISOString() }).eq("id", biz);
    await page.reload();
    await expect(main.getByText(/Your first 3 months free ended on/)).toBeVisible();
    await expect(main.getByText(/A service fee of 5% \(GST included, at least \$1\.50\)/)).toBeVisible();
    await main.getByRole("button", { name: "Connect Stripe" }).click();
    await expect(main.getByText("Taking payments")).toBeVisible();
    await page.context().clearCookies();

    // The pet owner pays in full when sending the request.
    await signIn(page, customerEmail, PASSWORD);
    await page.goto(`/me/book?pet=${pet}&salon=${slug}`);
    await main.getByRole("checkbox", { name: /Full groom/ }).check();
    await main.getByRole("button", { name: "Next" }).click();
    await main.getByLabel("Date").fill(localDate(4));
    await main.getByLabel("Time").selectOption("10:00");
    await main.getByRole("button", { name: "Next" }).click();
    await main.getByRole("button", { name: "Next" }).click();
    await expect(main.getByText(/You'll pay \$95\.00 securely with Stripe now/)).toBeVisible();
    await noSeriousViolations(page);
    await main.getByRole("button", { name: "Pay $95.00 and send" }).click();
    await expect(page.getByRole("heading", { name: "Test checkout" })).toBeVisible();
    await page.getByRole("button", { name: "Pay (test)" }).click();
    await expect(main.getByRole("heading", { name: "Your grooming request has been submitted!" })).toBeVisible();
    await expect(main.getByText("Paid $95.00")).toBeVisible();
    await noSeriousViolations(page);
    const paid = (await db.from("payments").select("status, amount_cents, fee_cents").eq("business_id", biz)).data;
    expect(paid).toEqual([{ status: "paid", amount_cents: 9500, fee_cents: 475 }]);
    await page.context().clearCookies();

    // The salon sees it paid and the fee on this month's statement.
    await signIn(page, ownerEmail, PASSWORD);
    await page.goto(`/b/${slug}/payments`);
    await expect(main.getByText("$4.75").first()).toBeVisible();
    await expect(main.getByText("Includes GST of")).toBeVisible();
    await expect(main.getByText("$0.43")).toBeVisible();
    // This month isn't over, so it's "fees so far"; the tax invoice is issued on the 1st of next month.
    await expect(main.getByRole("heading", { name: /^Fees so far · / })).toBeVisible();
    await expect(main.getByText(/Your tax invoice for .+ is issued on 1 /)).toBeVisible();
    await noSeriousViolations(page);
    // Last month's statement is final: a tax invoice with its number and date of issue.
    const now = new Date();
    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString();
    const thisMonthFirst = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const issuedOn = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(thisMonthFirst);
    const paidAt = (await db.from("payments").select("created_at").eq("business_id", biz).single()).data?.created_at ?? now.toISOString();
    await db.from("payments").update({ created_at: lastMonth }).eq("business_id", biz);
    await page.goto(`/b/${slug}/payments?month=${lastMonth.slice(0, 7)}`);
    await expect(main.getByRole("heading", { name: /^Tax invoice · / })).toBeVisible();
    await expect(main.getByText("Date of issue")).toBeVisible();
    await expect(main.getByText(issuedOn, { exact: true })).toBeVisible();
    await expect(main.getByText("Lyra Pet Test Pty Ltd")).toBeVisible();
    await noSeriousViolations(page);
    await db.from("payments").update({ created_at: paidAt }).eq("business_id", biz);
    await page.goto(`/b/${slug}/requests`);
    await expect(main.getByText("Paid $95.00")).toBeVisible();
    await main.getByRole("button", { name: "Decline", exact: true }).click();
    await main.getByRole("button", { name: "Decline request" }).click();
    await expect.poll(async () => (await db.from("payments").select("status").eq("business_id", biz).single()).data?.status).toBe("refunded");
  } finally {
    await db.from("businesses").delete().eq("id", biz);
    await db.auth.admin.deleteUser(owner);
    await db.auth.admin.deleteUser(customer);
  }
});

test("a Stripe account that finished onboarding elsewhere shows as ready on the next visit", async ({ page }, info) => {
  const db = admin();
  const project = info.project.name;
  const ownerEmail = uniqueEmail("pay-sync", project);
  const owner = (await db.auth.admin.createUser({ email: ownerEmail, password: PASSWORD, email_confirm: true, user_metadata: { intent: "business" } })).data.user?.id ?? "";
  const slug = uniqueSlug("paysync", project);
  const biz = (await db.from("businesses").insert({ name: `Sync Test Salon ${project}`, slug, timezone: TZ, created_by: owner }).select("id").single()).data?.id ?? "";
  try {
    await db.from("business_members").insert({ business_id: biz, user_id: owner, role: "owner", display_name: "Olive" });
    // Saved as not ready (as if the return redirect and webhook were both missed); the provider now reports it ready.
    const { error } = await db.rpc("sync_payment_account", { p_business: biz, p_account: `acct_${project}${Date.now().toString(36)}`, p_charges: false, p_payouts: false, p_details: true });
    expect(error).toBeNull();

    await signIn(page, ownerEmail, PASSWORD);
    // The old Settings address (used by onboarding links issued before the move) redirects, keeping the query.
    await page.goto(`/b/${slug}/settings/payments?returned=1`);
    await expect(page).toHaveURL(new RegExp(`/b/${slug}/payments\\?returned=1$`));
    // A plain visit, without ?returned=1, asks the provider again.
    await page.goto(`/b/${slug}/payments`);
    const main = page.getByRole("main");
    await expect(main.getByText("Taking payments")).toBeVisible();
    await expect(main.getByRole("button", { name: /Finish setting up Stripe|Check your Stripe details/ })).toHaveCount(0);
    const { data } = await db.from("payment_accounts").select("charges_enabled").eq("business_id", biz).single();
    expect(data?.charges_enabled).toBe(true);
  } finally {
    await db.from("businesses").delete().eq("id", biz);
    await db.auth.admin.deleteUser(owner);
  }
});
