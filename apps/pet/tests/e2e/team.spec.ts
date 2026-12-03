import { expect, test } from "@playwright/test";
import { admin, emailLink, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/** Staff invitations and team management (ADR 0012): invite by email, join by signing up, then change roles and remove. */
const PASSWORD = "a-strong-passphrase-42";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:55324";

/** The invite link in the newest email to `to` (sent through the fake provider to Mailpit). */
async function inviteLink(to: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const search = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}" subject:"invited you"`)}`).then((r) => r.json());
    const id: string | undefined = search.messages?.[0]?.ID;
    if (id) {
      const m = await fetch(`${MAILPIT}/api/v1/message/${id}`).then((r) => r.json());
      const link = String(m.Text ?? "").match(/https?:\/\/\S+\/invite\/[A-Za-z0-9_-]{43}/)?.[0];
      if (link) return new URL(link).pathname;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no invitation email for ${to}`);
}

test("an owner invites a groomer who signs up and joins, then changes their role and removes them", async ({ page }, info) => {
  test.setTimeout(120_000);
  const db = admin();
  const ownerEmail = uniqueEmail("team-owner", info.project.name);
  const ownerId = (await db.auth.admin.createUser({ email: ownerEmail, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Olive Owner" } })).data.user?.id ?? "";
  const name = `Team Spirit ${info.project.name}`;
  const slug = uniqueSlug("teamspirit", info.project.name);
  const bizId = (await db.from("businesses").insert({ name, slug, created_by: ownerId }).select("id").single()).data?.id ?? "";
  const inviteeEmail = uniqueEmail("team-gia", info.project.name);
  let inviteeId = "";
  try {
    await db.from("business_members").insert({ business_id: bizId, user_id: ownerId, role: "owner", display_name: "Olive" });
    await signIn(page, ownerEmail, PASSWORD);
    await page.goto(`/b/${slug}/settings`);
    const main = page.getByRole("main");
    await main.getByRole("link", { name: "Invite & manage team" }).click();
    await expect(page).toHaveURL(new RegExp(`/b/${slug}/settings/team$`));
    await main.getByLabel("Email address").fill(inviteeEmail);
    await main.getByLabel("Name (optional)").fill("Gia");
    await main.getByLabel("Role", { exact: true }).selectOption("groomer");
    await main.getByRole("button", { name: "Send invitation" }).click();
    await expect(main.getByRole("status")).toContainText(`Invitation emailed to ${inviteeEmail}.`);
    await expect(main.getByLabel("Invitation link")).toHaveValue(/\/invite\/[A-Za-z0-9_-]{43}$/);
    await expect(main.getByText(`Gia · ${inviteeEmail}`)).toBeVisible();
    await noSeriousViolations(page);

    // The invitee opens the emailed link signed out, creates an account and joins.
    const link = await inviteLink(inviteeEmail);
    await page.context().clearCookies();
    await page.goto(link);
    await expect(main.getByRole("heading", { level: 1, name: `Join ${name}` })).toBeVisible();
    await expect(main.getByText("Olive invited you to join as groomer.")).toBeVisible();
    await noSeriousViolations(page);
    await main.getByRole("link", { name: "Create an account" }).click();
    await expect(main.getByText("Use the email address your invitation was sent to.")).toBeVisible();
    await expect(main.getByText("A grooming business", { exact: true })).toHaveCount(0);
    await main.getByLabel("Your name").fill("Gia Groomer");
    await main.getByLabel("Email").fill(inviteeEmail);
    await main.getByLabel("Password").fill(PASSWORD);
    await main.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto(await emailLink(inviteeEmail));
    await expect(page).toHaveURL(new RegExp(`${link}$`));
    await main.getByRole("button", { name: `Join ${name}` }).click();
    await expect(page).toHaveURL(new RegExp(`/b/${slug}$`));
    inviteeId = (await db.from("business_members").select("user_id").eq("business_id", bizId).eq("role", "groomer").single()).data?.user_id ?? "";
    expect(inviteeId).not.toBe("");

    // The link is spent.
    await page.goto(link);
    await expect(main.getByText("This invitation has already been used.")).toBeVisible();

    // The owner sees Gia join, changes the role, then removes her.
    await page.context().clearCookies();
    await signIn(page, ownerEmail, PASSWORD);
    await page.goto(`/b/${slug}/settings/team`);
    const team = main.getByRole("list", { name: "Team members" });
    await expect(team.getByText("Gia", { exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Invitations" })).toHaveCount(0);
    await main.getByLabel("Role for Gia").selectOption("receptionist");
    await expect.poll(async () => (await db.from("business_members").select("role").eq("business_id", bizId).eq("user_id", inviteeId).single()).data?.role).toBe("receptionist");
    page.once("dialog", (d) => void d.accept());
    await main.getByRole("button", { name: "Remove Gia" }).click();
    await expect(team.getByText("Gia", { exact: true })).toHaveCount(0);
    expect((await db.from("business_members").select("status").eq("business_id", bizId).eq("user_id", inviteeId).single()).data?.status).toBe("suspended");
    // You can't remove yourself.
    await expect(main.getByRole("button", { name: "Remove Olive" })).toHaveCount(0);
  } finally {
    await db.from("businesses").delete().eq("id", bizId);
    for (const id of [ownerId, inviteeId].filter(Boolean)) await db.auth.admin.deleteUser(id);
  }
});

test("an invitation opened in the wrong account says so, and a bad link is explained", async ({ page }, info) => {
  const db = admin();
  const ownerEmail = uniqueEmail("team-owner2", info.project.name);
  const otherEmail = uniqueEmail("team-other", info.project.name);
  const ownerId = (await db.auth.admin.createUser({ email: ownerEmail, password: PASSWORD, email_confirm: true })).data.user?.id ?? "";
  const otherId = (await db.auth.admin.createUser({ email: otherEmail, password: PASSWORD, email_confirm: true })).data.user?.id ?? "";
  const slug = uniqueSlug("teamwrong", info.project.name);
  const bizId = (await db.from("businesses").insert({ name: "Wrong Door Grooming", slug, created_by: ownerId }).select("id").single()).data?.id ?? "";
  try {
    await db.from("business_members").insert({ business_id: bizId, user_id: ownerId, role: "owner", display_name: "Owen" });
    await signIn(page, ownerEmail, PASSWORD);
    await page.goto(`/b/${slug}/settings/team`);
    const main = page.getByRole("main");
    const invitee = uniqueEmail("team-someone", info.project.name);
    await main.getByLabel("Email address").fill(invitee);
    await main.getByRole("button", { name: "Send invitation" }).click();
    const link = new URL(await main.getByLabel("Invitation link").inputValue()).pathname;

    await page.context().clearCookies();
    await signIn(page, otherEmail, PASSWORD);
    await page.goto(link);
    await expect(main.getByRole("alert")).toContainText(`You're signed in as ${otherEmail}, but this invitation is for t***@example.test.`);
    await expect(main.getByRole("button", { name: "Join Wrong Door Grooming" })).toHaveCount(0);
    await main.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(link)}$`));

    await page.goto("/invite/not-a-real-token");
    await expect(main.getByRole("heading", { level: 1, name: "This link isn't valid" })).toBeVisible();
    await noSeriousViolations(page);
  } finally {
    await db.from("businesses").delete().eq("id", bizId);
    for (const id of [ownerId, otherId]) await db.auth.admin.deleteUser(id);
  }
});
