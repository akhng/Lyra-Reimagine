import { expect, test } from "@playwright/test";
import { noSeriousViolations } from "./helpers";

/** Installable web app basics (ADR 0010): manifest and icons, an offline page, and the app-link files. */

test("the site is installable: a manifest with working icons, and home-screen icons", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/manifest.webmanifest");
  const manifest = await (await request.get(href ?? "")).json();
  expect(manifest).toMatchObject({ name: "Lyra Pet", start_url: "/home", display: "standalone" });
  expect(manifest.icons.map((i: { purpose: string }) => i.purpose)).toEqual(["any", "any", "maskable", "monochrome"]);
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  for (const src of [...manifest.icons.map((i: { src: string }) => i.src), apple ?? ""]) {
    const res = await request.get(src);
    expect(res.status(), src).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});

test("pages that can't load offline show the offline page", async ({ page, context }) => {
  await page.goto("/login");
  // The service worker takes control once it's installed.
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === "activated" && navigator.serviceWorker.controller !== null, undefined, { timeout: 15_000 });
  await context.setOffline(true);
  try {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "You're offline" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Try again" })).toBeVisible();
    await noSeriousViolations(page);
  } finally {
    await context.setOffline(false);
  }
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
});

test("the app-link files are valid JSON and empty until the mobile apps exist", async ({ request }) => {
  const android = await request.get("/.well-known/assetlinks.json");
  expect(android.status()).toBe(200);
  expect(android.headers()["content-type"]).toContain("application/json");
  expect(await android.json()).toEqual([]);
  const ios = await request.get("/.well-known/apple-app-site-association");
  expect(ios.headers()["content-type"]).toContain("application/json");
  expect(await ios.json()).toEqual({ applinks: { details: [] }, webcredentials: { apps: [] } });
});
