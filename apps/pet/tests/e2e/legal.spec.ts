import { expect, test } from "@playwright/test";
import { noSeriousViolations } from "./helpers";

/** Privacy Policy and terms: public, linked from the landing page and sign-up, accessible at every viewport. */

test("the legal pages are public, linked from the landing page and sign-up, and show the operator's details", async ({ page }) => {
  await page.goto("/");
  const legal = page.getByRole("navigation", { name: "Legal" });
  await legal.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  // The test server sets PLATFORM_LEGAL_NAME and PLATFORM_ABN (playwright.config.ts) but no contact email.
  await expect(page.getByRole("main").getByText("Lyra Pet Test Pty Ltd").first()).toBeVisible();
  await expect(page.getByRole("main").getByText("[CONTACT EMAIL]").first()).toBeVisible();
  // Not reviewed by a lawyer yet, so the draft notice shows.
  await expect(page.getByRole("note")).toContainText("Draft.");
  await noSeriousViolations(page);

  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Customer terms" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.getByRole("heading", { level: 1, name: "Customer terms" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "4. Refunds" })).toBeVisible();
  await noSeriousViolations(page);

  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Business terms" }).click();
  await expect(page).toHaveURL(/\/terms\/business$/);
  await expect(page.getByRole("heading", { level: 1, name: "Business terms" })).toBeVisible();
  await expect(page.getByText("Free for your first 3 months.")).toBeVisible();
  await expect(page.getByText("5% of the amount paid, or $1.50 if that is greater, but never more than half of the amount paid")).toBeVisible();
  await expect(page.getByRole("heading", { name: "11. Disputes between you and us" })).toBeVisible();
  await expect(page.getByText(/Victorian Small Business Commission/)).toBeVisible();
  await noSeriousViolations(page);

  await page.goto("/signup");
  const form = page.getByRole("main");
  await expect(form.getByText("By creating an account you agree to our")).toBeVisible();
  await form.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
});
