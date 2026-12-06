import { expect, test } from "@playwright/test";
import { admin, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/** Account deletion (ADR 0009): self-service from the app, a public how-to page, and a guard for a salon's only owner. */
const PASSWORD = "a-strong-passphrase-42";

test("a pet owner deletes their account", async ({ page }, info) => {
  const db = admin();
  const email = uniqueEmail("delete-owner", info.project.name);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Dee Lete", intent: "owner" } });
  const userId = data.user?.id ?? "";
  try {
    const pet = (await db.from("owner_pets").insert({ user_id: userId, name: "Pip", species: "dog" }).select("id").single()).data?.id ?? "";
    const photo = `${userId}/pets/${pet}/pip.png`;
    // A 1×1 PNG: the photo must go with the account.
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
    expect((await db.storage.from("owner-media").upload(photo, png, { contentType: "image/png" })).error).toBeNull();
    await signIn(page, email, PASSWORD);
    await page.goto("/me");
    await page.getByRole("banner").getByRole("link", { name: "Account" }).click();
    await expect(page).toHaveURL(/\/me\/account$/);
    await expect(page.getByRole("heading", { level: 1, name: "Your account" })).toBeVisible();
    await expect(page.getByText("Your pet profiles and their photos")).toBeVisible();
    await noSeriousViolations(page);

    // The wrong email doesn't delete anything.
    await page.getByLabel("Type your email address to confirm").fill("someone-else@example.test");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByText("Type the email address you sign in with.")).toBeVisible();
    expect((await db.auth.admin.getUserById(userId)).data.user).not.toBeNull();

    await page.getByLabel("Type your email address to confirm").fill(email.toUpperCase());
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page).toHaveURL(/\/account-deleted$/);
    await expect(page.getByRole("heading", { level: 1, name: "Your account has been deleted" })).toBeVisible();
    await noSeriousViolations(page);

    expect((await db.auth.admin.getUserById(userId)).data.user).toBeNull();
    expect((await db.from("owner_pets").select("id").eq("user_id", userId)).data).toEqual([]);
    expect((await db.storage.from("owner-media").list(`${userId}/pets/${pet}`)).data).toEqual([]);
    // Signed out: their account page sends them to sign in, and the old password no longer works.
    await page.goto("/me/account");
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  } finally {
    await db.auth.admin.deleteUser(userId);
  }
});

test("a salon's only owner is asked to hand over the business first", async ({ page }, info) => {
  const db = admin();
  const email = uniqueEmail("delete-sole", info.project.name);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { intent: "business" } });
  const ownerId = data.user?.id ?? "";
  const name = `Sole Owner Salon ${info.project.name}`;
  const biz = (await db.from("businesses").insert({ name, slug: uniqueSlug("sole", info.project.name), created_by: ownerId }).select("id").single()).data;
  try {
    await db.from("business_members").insert({ business_id: biz?.id ?? "", user_id: ownerId, role: "owner", display_name: "Solo" });
    await signIn(page, email, PASSWORD);
    await page.goto("/me/account");
    await expect(page.getByRole("main").getByRole("alert")).toContainText(`You're the only owner of ${name}.`);
    await expect(page.getByRole("button", { name: "Delete my account" })).toHaveCount(0);
    await noSeriousViolations(page);
  } finally {
    await db.from("businesses").delete().eq("id", biz?.id ?? "");
    await db.auth.admin.deleteUser(ownerId);
  }
});

test("the public how-to page is linked from every legal footer", async ({ page }) => {
  await page.goto("/privacy");
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Delete your account" }).click();
  await expect(page).toHaveURL(/\/delete-account$/);
  await expect(page.getByRole("heading", { level: 1, name: "Delete your Lyra Pet account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in to Lyra Pet" })).toHaveAttribute("href", "/login?next=/me/account");
  await noSeriousViolations(page);
});
