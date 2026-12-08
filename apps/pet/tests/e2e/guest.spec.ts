import { expect, test } from "@playwright/test";
import { admin, emailLink, enablePayments, noSeriousViolations, uniqueEmail, uniqueSlug } from "./helpers";

/**
 * Guest mode (ADR 0014): a signed-out visitor can look around the pet owner
 * pages, and is asked to sign up only when they try to do something, then
 * comes back to where they were.
 */
const PASSWORD = "a-strong-passphrase-42";
const TZ = "Australia/Melbourne";

async function listedSalon(project: string) {
  const db = admin();
  const email = uniqueEmail("guest-owner", project);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { intent: "business" } });
  const ownerId = data.user?.id ?? "";
  const slug = uniqueSlug("guest", project);
  const name = `Guest Test Salon ${project}`;
  const biz = (await db.from("businesses").insert({ name, slug, timezone: TZ, created_by: ownerId }).select("id").single()).data;
  if (!biz) throw new Error("business insert failed");
  await db.from("business_members").insert({ business_id: biz.id, user_id: ownerId, role: "owner", display_name: "Olive" });
  await db.from("locations").insert({ business_id: biz.id, name: "Studio", timezone: TZ, suburb: "Carlton" });
  await db.from("services").insert({ business_id: biz.id, name: "Full groom", duration_minutes: 90, buffer_minutes: 15, base_price_cents: 9500, bookable_online: true });
  await db.from("marketplace_profiles").insert({ business_id: biz.id, listed: true, accepting_requests: true });
  await enablePayments(biz.id);
  return { slug, name, cleanup: async () => { await db.from("businesses").delete().eq("id", biz.id); await db.auth.admin.deleteUser(ownerId); } };
}

test("a guest opening the app looks around the pet owner pages without signing in", async ({ page }) => {
  // The installed app starts at /home.
  await page.goto("/home");
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Lyra Pet!" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign up", exact: true })).toHaveAttribute("href", "/signup?next=%2Fme");
  await expect(page.getByRole("link", { name: "Account", exact: true })).toHaveCount(0);
  await noSeriousViolations(page);

  const nav = page.getByRole("navigation", { name: "Main" });
  for (const [label, heading] of [["Book", "Book a groom"], ["Bookings", "Bookings"], ["Messages", "Messages"]] as const) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText("Example", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Create a free account" })).toBeVisible();
    await noSeriousViolations(page);
  }
  await nav.getByRole("link", { name: "Salons", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Grooming salons" })).toBeVisible();
  await page.goto("/me/rewards");
  await expect(page.getByRole("heading", { level: 1, name: "Rewards" })).toBeVisible();

  // Private pages still need an account.
  await page.goto("/me/account");
  await expect(page).toHaveURL(/\/login\?next=%2Fme%2Faccount$/);
  await page.goto("/me/pets/new");
  await expect(page).toHaveURL(/\/login\?next=%2Fme%2Fpets%2Fnew$/);
});

test("a guest is asked to sign up when they request a groom, then carries on", async ({ page }, info) => {
  test.setTimeout(90_000);
  const s = await listedSalon(info.project.name);
  const email = uniqueEmail("guest-new", info.project.name);
  try {
    await page.goto("/me/salons");
    await page.getByRole("link", { name: s.name }).click();
    await expect(page.getByRole("heading", { level: 1, name: s.name })).toBeVisible();
    await expect(page.getByText("Full groom")).toBeVisible();

    // Every action asks first; "Keep looking around" leaves them where they were.
    await page.getByRole("button", { name: `Save ${s.name} to favourites` }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Save your favourite salons" })).toBeVisible();
    await noSeriousViolations(page);
    await dialog.getByRole("button", { name: "Keep looking around" }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: "Request a groom" }).click();
    await expect(dialog.getByRole("heading", { name: "Book your first groom" })).toBeVisible();
    await dialog.getByRole("link", { name: "Create a free account" }).click();
    await expect(page).toHaveURL(new RegExp(`/signup\\?next=%2Fme%2Fbook%3Fsalon%3D${s.slug}$`));

    await page.getByLabel("Your name").fill("Gwen Guest");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.goto(await emailLink(email));
    // Back where they left off: booking with that salon, starting with their pet.
    await expect(page).toHaveURL(new RegExp(`/me/book\\?salon=${s.slug}$`));
    await expect(page.getByRole("heading", { name: "Add a pet first" })).toBeVisible();
  } finally {
    const { data } = await admin().auth.admin.listUsers({ perPage: 1000 });
    const id = data.users.find((u) => u.email === email)?.id;
    if (id) await admin().auth.admin.deleteUser(id);
    await s.cleanup();
  }
});
