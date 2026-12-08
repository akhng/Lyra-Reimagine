import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { admin, enablePayments, noSeriousViolations, payRequest, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/** Business closure (ADR 0011): the owner closes from Settings; customers are told; the records stay with the owner. */
const PASSWORD = "a-strong-passphrase-42";

test("an owner closes their business and keeps its records", async ({ page }, info) => {
  test.setTimeout(120_000);
  const db = admin();
  const user = async (prefix: string, name: string) => {
    const email = uniqueEmail(prefix, info.project.name);
    const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: name } });
    return { email, id: data.user?.id ?? "" };
  };
  const owner = await user("close-owner", "Olive Owner");
  const groomer = await user("close-groomer", "Gus Groomer");
  const customer = await user("close-customer", "Cara Customer");
  const name = `Last Bark ${info.project.name}`;
  const slug = uniqueSlug("lastbark", info.project.name);
  const biz = (await db.from("businesses").insert({ name, slug, created_by: owner.id }).select("id").single()).data;
  const bizId = biz?.id ?? "";
  try {
    const members = (await db.from("business_members").insert([{ business_id: bizId, user_id: owner.id, role: "owner", display_name: "Olive" }, { business_id: bizId, user_id: groomer.id, role: "groomer", display_name: "Gus" }]).select("id, role")).data ?? [];
    const location = (await db.from("locations").insert({ business_id: bizId, name: "Studio" }).select("id").single()).data?.id ?? "";
    const service = (await db.from("services").insert({ business_id: bizId, name: "Full groom", duration_minutes: 60, base_price_cents: 9000, bookable_online: true }).select("id").single()).data?.id ?? "";
    await db.from("booking_policies").insert({ business_id: bizId });
    await db.from("marketplace_profiles").insert({ business_id: bizId, listed: true });
    await enablePayments(bizId);
    // A customer's request through Lyra Pet, and a phone booking the salon made itself.
    const cdb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", { auth: { persistSession: false } });
    await cdb.auth.signInWithPassword({ email: customer.email, password: PASSWORD });
    const ownerPet = (await cdb.from("owner_pets").insert({ user_id: customer.id, name: "Pepper", species: "dog" }).select("id").single()).data?.id ?? "";
    const submitted = await cdb.rpc("submit_booking_request", { p_slug: slug, p_owner_pet: ownerPet, p_service_ids: [service], p_preferred_start: new Date(Date.now() + 5 * 86_400_000).toISOString(), p_windows: [], p_notes: "" });
    expect(submitted.error).toBeNull();
    await payRequest(submitted.data as string);
    const walkIn = (await db.from("customers").insert({ business_id: bizId, first_name: "Wendy", last_name: "Walker" }).select("id").single()).data?.id ?? "";
    await db.from("customer_contacts").insert({ customer_id: walkIn, business_id: bizId, mobile: "0400 000 111" });
    const rex = (await db.from("pets").insert({ business_id: bizId, customer_id: walkIn, name: "Rex", species: "dog" }).select("id").single()).data?.id ?? "";
    const start = Date.now() + 2 * 86_400_000;
    await db.from("appointments").insert({ business_id: bizId, location_id: location, customer_id: walkIn, pet_id: rex, groomer_id: members.find((m) => m.role === "groomer")?.id ?? "", starts_at: new Date(start).toISOString(), service_ends_at: new Date(start + 3_600_000).toISOString(), ends_at: new Date(start + 3_600_000).toISOString() });

    await signIn(page, owner.email, PASSWORD);
    await page.goto(`/b/${slug}/settings`);
    const main = page.getByRole("main");
    await main.getByRole("link", { name: "Close the business" }).click();
    await expect(page).toHaveURL(new RegExp(`/b/${slug}/settings/close$`));
    await expect(main.getByRole("heading", { level: 1, name: "Close the business" })).toBeVisible();
    await expect(main.getByText("1 upcoming request or booking made through Lyra Pet is cancelled")).toBeVisible();
    await expect(main.getByText("1 team member loses access.")).toBeVisible();
    const unlinked = main.getByRole("region", { name: "Tell these customers yourself" });
    await expect(unlinked.getByText("Wendy Walker")).toBeVisible();
    await expect(unlinked.getByText("0400 000 111")).toBeVisible();
    await noSeriousViolations(page);

    // The wrong name closes nothing.
    await main.getByLabel(`Type "${name}" to confirm`).fill("Some other salon");
    await main.getByRole("button", { name: "Close the business" }).click();
    await expect(main.getByText("Type the business name exactly as it appears above.")).toBeVisible();
    expect((await db.from("businesses").select("status").eq("id", bizId).single()).data?.status).toBe("active");

    await main.getByLabel(`Type "${name}" to confirm`).fill(name.toLowerCase());
    await main.getByRole("button", { name: "Close the business" }).click();
    await expect(page).toHaveURL(new RegExp(`/me/records/${slug}\\?closed=1$`));
    await expect(main.getByRole("heading", { level: 1, name: `${name} records` })).toBeVisible();
    await expect(main.getByRole("status")).toContainText(`${name} is closed.`);
    await expect(main.getByRole("heading", { name: /^Statement · / })).toBeVisible();
    await noSeriousViolations(page);

    // The staff app is gone; the records are linked from the account page.
    const gone = await page.goto(`/b/${slug}`);
    expect(gone?.status()).toBe(404);
    await page.goto("/me/account");
    await main.getByRole("link", { name: `${name} records` }).click();
    await expect(page).toHaveURL(new RegExp(`/me/records/${slug}$`));

    // The customer was told, and the salon is no longer listed.
    await page.context().clearCookies();
    await signIn(page, customer.email, PASSWORD);
    await page.goto("/me/notifications");
    await expect(main.getByText(`${name} has closed`)).toBeVisible();
    const listing = await page.goto(`/me/salons/${slug}`);
    expect(listing?.status()).toBe(404);
  } finally {
    await db.from("businesses").delete().eq("id", bizId);
    for (const u of [owner, groomer, customer]) await db.auth.admin.deleteUser(u.id);
  }
});
