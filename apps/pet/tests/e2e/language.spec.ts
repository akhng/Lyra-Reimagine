import { expect, test } from "@playwright/test";
import { admin, noSeriousViolations, signIn, uniqueEmail, uniqueSlug } from "./helpers";

/**
 * Languages (ADR 0015): English, Simplified Chinese, Vietnamese, Japanese and
 * Korean. The choice is remembered in a cookie, follows a signed-in person
 * to new devices, and legal documents stay in English.
 */
const PASSWORD = "a-strong-passphrase-42";

test("a visitor switches language and the app remembers it", async ({ page }) => {
  await page.goto("/me");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Lyra Pet!" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-AU");

  await page.getByLabel("Language").selectOption("zh-Hans");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans-CN");
  await expect(page.getByRole("heading", { level: 1, name: "欢迎来到 Lyra Pet！" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "主导航" }).getByRole("link", { name: "美容店", exact: true })).toBeVisible();
  await noSeriousViolations(page);

  // Remembered on the next visit, including the page title.
  await page.goto("/me/salons");
  await expect(page.getByRole("heading", { level: 1, name: "宠物美容店" })).toBeVisible();
  await expect(page).toHaveTitle("美容店 · Lyra Pet");

  // Legal references stay in English, marked as English for screen readers.
  await page.goto("/signup");
  await expect(page.getByRole("heading", { level: 1, name: "创建账户" })).toBeVisible();
  const privacy = page.getByRole("link", { name: "Privacy Policy" }).first();
  await expect(privacy).toBeVisible();
  await expect(privacy.locator("xpath=ancestor-or-self::*[@lang][1]")).toHaveAttribute("lang", "en-AU");
  await noSeriousViolations(page);

  await page.getByLabel("语言").selectOption("ko");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko-KR");
  await page.getByLabel("언어").selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-AU");
});

test("the browser's language is used until the visitor chooses one", async ({ browser }) => {
  const context = await browser.newContext({ locale: "vi-VN" });
  const page = await context.newPage();
  await page.goto("/me");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi-VN");
  await expect(page.getByRole("heading", { level: 1, name: "Chào mừng đến với Lyra Pet!" })).toBeVisible();
  await noSeriousViolations(page);
  await context.close();
});

test("a signed-in person's language follows them to a new device", async ({ page }, info) => {
  const db = admin();
  const email = uniqueEmail("lang", info.project.name);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Aiko Tanaka", intent: "owner", locale: "ja" } });
  try {
    // A fresh browser with no cookie starts in English, then signs in.
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/me$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja-JP");
    await expect(page.getByRole("heading", { level: 1, name: "おかえりなさい、Aikoさん！" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "マイペット" })).toBeVisible();
    await noSeriousViolations(page);
  } finally {
    if (data.user) await db.auth.admin.deleteUser(data.user.id);
  }
});

test("salon screens follow the staff member's language, and tax invoices stay in English", async ({ page }, info) => {
  const db = admin();
  const email = uniqueEmail("lang-staff", info.project.name);
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Min-jun Kim", intent: "business", locale: "ko" } });
  if (!data.user) throw new Error("createUser failed");
  const slug = uniqueSlug("lang", info.project.name);
  const biz = (await db.from("businesses").insert({ name: "Hangul Grooming", slug, timezone: "Australia/Sydney", created_by: data.user.id }).select("id").single()).data;
  try {
    if (!biz) throw new Error("business insert failed");
    await db.from("business_members").insert({ business_id: biz.id, user_id: data.user.id, role: "owner", display_name: "Min-jun" });
    await db.from("locations").insert({ business_id: biz.id, name: "Studio", timezone: "Australia/Sydney" });
    await signIn(page, email, PASSWORD);
    await expect(page.locator("html")).toHaveAttribute("lang", "ko-KR");

    await page.goto(`/b/${slug}/settings/hours`);
    await expect(page.getByRole("heading", { level: 1, name: "영업시간 및 온라인 예약" })).toBeVisible();
    // On phones and tablets the menu sits behind a button.
    const menu = page.getByRole("button", { name: "메뉴 열기" });
    if (await menu.isVisible()) await menu.click();
    await expect(page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "캘린더" }).first()).toBeVisible();
    // Weekdays come from the formatter, so they read naturally in Korean.
    await expect(page.getByRole("group", { name: "월요일" }).first()).toBeVisible();
    await noSeriousViolations(page);

    await page.goto(`/b/${slug}/payments`);
    await expect(page.getByRole("heading", { level: 1, name: "결제 관리" })).toBeVisible();
    await expect(page.getByText("세금 계산서는 영어로 제공돼요.")).toBeVisible();
    const invoice = page.getByRole("heading", { name: /^(Tax invoice|Fees so far) · / });
    await expect(invoice).toBeVisible();
    await expect(invoice.locator("xpath=ancestor-or-self::*[@lang][1]")).toHaveAttribute("lang", "en-AU");
    await noSeriousViolations(page);

    // Messages from the server (validation, errors) are in the staff member's language too.
    await page.goto(`/b/${slug}/services`);
    const main = page.getByRole("main");
    await main.getByLabel("서비스 이름").fill("목욕");
    await main.getByLabel("기본 가격 (호주 달러, GST 포함)").fill("twenty");
    await main.getByRole("button", { name: "서비스 추가" }).click();
    await expect(main.getByText("가격을 달러로 입력하세요 (예: 85, 85.50)")).toBeVisible();
  } finally {
    if (biz) await db.from("businesses").delete().eq("id", biz.id);
    await db.auth.admin.deleteUser(data.user.id);
  }
});
