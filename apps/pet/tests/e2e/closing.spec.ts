import { expect, test } from "@playwright/test";
import { admin, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/**
 * Finished appointments nobody closed are hard to miss: listed on the dashboard with one-tap
 * buttons, called out on the revenue tile, the calendar and the appointment page. Revenue counts
 * completed appointments only.
 */
const PASSWORD = "a-strong-passphrase-42";
const TZ = "Australia/Melbourne";
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

async function salon(project: string) {
  const db = admin();
  const email = uniqueEmail("close-owner", project);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  const ownerId = data.user?.id ?? "";
  const biz = (await db.from("businesses").insert({ name: "Closing Test Grooming", slug: uniqueSlug("close", project), timezone: TZ, created_by: ownerId }).select("id, slug").single()).data;
  if (!biz) throw new Error("business insert failed");
  const member = (await db.from("business_members").insert({ business_id: biz.id, user_id: ownerId, role: "owner", display_name: "Olive" }).select("id").single()).data?.id ?? "";
  const location = (await db.from("locations").insert({ business_id: biz.id, name: "Studio", timezone: TZ }).select("id").single()).data?.id ?? "";
  const customer = (await db.from("customers").insert({ business_id: biz.id, first_name: "Sam", last_name: "Lee" }).select("id").single()).data?.id ?? "";
  const pet = async (name: string) => (await db.from("pets").insert({ business_id: biz.id, customer_id: customer, name }).select("id").single()).data?.id ?? "";
  const appointment = async (petId: string, startHoursAgo: number, status: "confirmed" | "checked_in") =>
    (
      await db
        .from("appointments")
        .insert({ business_id: biz.id, location_id: location, customer_id: customer, pet_id: petId, groomer_id: member, starts_at: hoursAgo(startHoursAgo), service_ends_at: hoursAgo(startHoursAgo - 1), ends_at: hoursAgo(startHoursAgo - 1), status, price_estimate_cents: 9500 })
        .select("id")
        .single()
    ).data?.id ?? "";
  const biscuit = await appointment(await pet("Biscuit"), 3, "confirmed");
  const mochi = await appointment(await pet("Mochi"), 5, "checked_in");
  return { email, slug: biz.slug as string, biscuit, mochi, cleanup: async () => { await db.from("businesses").delete().eq("id", biz.id); await db.auth.admin.deleteUser(ownerId); } };
}

test("finished appointments are flagged until they're closed, and then count as revenue", async ({ page }, info) => {
  test.setTimeout(90_000);
  const s = await salon(info.project.name);
  try {
    await signIn(page, s.email, PASSWORD);
    await page.goto(`/b/${s.slug}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "2 finished appointments to close" })).toBeVisible();
    await expect(main.getByText("2 finished appointments aren't")).toBeVisible();
    await noSeriousViolations(page);

    // One tap closes it; it then counts towards revenue.
    await main.getByRole("button", { name: "Mark Biscuit · Sam Lee completed" }).click();
    await expect(main.getByRole("heading", { name: "1 finished appointment to close" })).toBeVisible();
    await expect(main.getByText("$95.00")).toBeVisible();
    await expect(main.getByText("1 finished appointment isn't")).toBeVisible();
    // A pet that checked in did come, so there's no no-show option.
    await expect(main.getByRole("button", { name: "Mark Mochi · Sam Lee no-show" })).toHaveCount(0);

    // The calendar marks it too.
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(hoursAgo(5)));
    await page.goto(`/b/${s.slug}/calendar?date=${date}`);
    await expect(page.getByText("Mark completed", { exact: true }).locator("visible=true").first()).toBeVisible();

    // And the appointment page says what to do.
    await page.goto(`/b/${s.slug}/appointments/${s.mochi}`);
    await expect(page.getByRole("status").filter({ hasText: "This appointment has finished." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Close this appointment" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark no-show" })).toHaveCount(0);
    await noSeriousViolations(page);
    await page.getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByRole("main").getByText("Completed", { exact: true }).first()).toBeVisible();

    await page.goto(`/b/${s.slug}`);
    await expect(page.getByRole("main").getByRole("heading", { name: /finished appointments? to close/ })).toHaveCount(0);
    await expect(page.getByRole("main").getByText("$190.00")).toBeVisible();
  } finally {
    await s.cleanup();
  }
});
