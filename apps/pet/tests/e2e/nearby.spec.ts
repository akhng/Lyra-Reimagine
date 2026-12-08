import { expect, test } from "@playwright/test";
import { admin, enablePayments, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/**
 * Salons near you (ADR 0016): pet owners choose a suburb, salons show how far
 * away they are (nearest first), and a salon more than 10 km away is clearly
 * flagged and confirmed before booking.
 */
const PASSWORD = "a-strong-passphrase-42";
const TZ = "Australia/Melbourne";

async function salon(project: string, tag: string, suburb: string, postcode: string) {
  const db = admin();
  const email = uniqueEmail(`${tag}-owner`, project);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { intent: "business" } });
  const ownerId = data.user?.id ?? "";
  const name = `${suburb} Grooming ${project} ${Date.now() % 100000}`;
  const biz = (await db.from("businesses").insert({ name, slug: uniqueSlug(tag, project), timezone: TZ, created_by: ownerId }).select("id, slug").single()).data;
  if (!biz) throw new Error("business insert failed");
  await db.from("locations").insert({ business_id: biz.id, name: "Studio", timezone: TZ, suburb, state: "VIC", postcode });
  await db.from("services").insert({ business_id: biz.id, name: "Full groom", duration_minutes: 90, buffer_minutes: 15, base_price_cents: 9500, bookable_online: true });
  await db.from("marketplace_profiles").insert({ business_id: biz.id, listed: true, accepting_requests: true });
  await enablePayments(biz.id);
  return { name, slug: biz.slug, cleanup: async () => { await db.from("businesses").delete().eq("id", biz.id); await db.auth.admin.deleteUser(ownerId); } };
}

test("pet owners see how far salons are, nearest first, and confirm a far salon before booking", async ({ page }, info) => {
  test.setTimeout(90_000);
  const near = await salon(info.project.name, "near", "Carlton", "3053");
  const far = await salon(info.project.name, "far", "Geelong", "3220");
  const db = admin();
  const email = uniqueEmail("near-owner", info.project.name);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Nia Park", intent: "owner" } });
  const userId = data.user?.id ?? "";
  try {
    await db.from("owner_pets").insert({ user_id: userId, name: "Pip", species: "dog" });
    await signIn(page, email, PASSWORD);

    // We don't know where they are yet, so the salon list asks.
    await page.goto("/me/salons");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Where are you?" })).toBeVisible();
    await noSeriousViolations(page);
    // Retry the typing until the page is interactive (typing before hydration does nothing).
    await expect(async () => {
      await main.getByLabel("Suburb or postcode").fill("");
      await main.getByLabel("Suburb or postcode").fill("3121");
      await expect(main.getByRole("button", { name: /Richmond\s+VIC 3121/ })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await main.getByRole("button", { name: /Richmond\s+VIC 3121/ }).click();

    // Nearest first, with distances; the far salon is clearly flagged.
    await expect(main.getByText("Near Richmond VIC 3121")).toBeVisible();
    const nearCard = main.getByRole("article").filter({ hasText: near.name });
    const farCard = main.getByRole("article").filter({ hasText: far.name });
    await expect(nearCard.getByText(/^About \d km away$/)).toBeVisible();
    await expect(farCard.getByText(/^Far from you · about \d+ km$/)).toBeVisible();
    const names = await main.getByRole("article").getByRole("heading").allTextContents();
    expect(names.indexOf(near.name)).toBeLessThan(names.indexOf(far.name));
    await expect(main.getByText(/postcode data from GeoNames/)).toBeVisible();
    await noSeriousViolations(page);

    // The far salon's page warns too.
    await page.goto(`/me/salons/${far.slug}`);
    await expect(main.getByRole("note", { name: new RegExp(`${far.name} is about \\d+ km from Richmond`) })).toBeVisible();

    // Booking it asks for confirmation first, and choosing another salon goes back.
    await main.getByRole("link", { name: "Request a groom" }).click();
    await expect(main.getByRole("note", { name: /Book with a salon about \d+ km away\?/ })).toBeVisible();
    await noSeriousViolations(page);
    await main.getByRole("link", { name: "Choose a nearer salon" }).click();
    await expect(main.getByRole("heading", { name: "2. Choose a salon" })).toBeVisible();

    // Confirming continues to the booking, still showing the distance.
    await page.goto(`/me/book?salon=${far.slug}`);
    await main.getByRole("link", { name: `Yes, book with ${far.name}` }).click();
    await expect(main.getByText(new RegExp(`${far.name} is about \\d+ km from you\\.`))).toBeVisible();
    await expect(main.getByRole("checkbox", { name: /Full groom/ })).toBeVisible();

    // A near salon goes straight to the booking.
    await page.goto(`/me/book?salon=${near.slug}`);
    await expect(main.getByRole("checkbox", { name: /Full groom/ })).toBeVisible();
    await expect(main.getByRole("note")).toHaveCount(0);

    // The suburb is saved on the account, so it follows them to a new device.
    const saved = (await db.auth.admin.getUserById(userId)).data.user?.user_metadata;
    expect(saved).toMatchObject({ country: "AU", state: "VIC", postcode: "3121", suburb: "Richmond" });
  } finally {
    await db.auth.admin.deleteUser(userId);
    await near.cleanup();
    await far.cleanup();
  }
});
