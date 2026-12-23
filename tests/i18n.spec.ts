import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { db } from "../src/lib/db";
import { LOCALE_COOKIE } from "../src/lib/i18n/locales";

/** Event that the test with the invalid backup file creates in the audit log. */
const IMPORT_FAILED_EVENT = "backup.import.failed";

let startedAt: Date;

test.beforeEach(() => {
  startedAt = new Date();
});

test.afterEach(async () => {
  // Delete only the entries created by this test run, no other logs.
  await db.auditLog.deleteMany({
    where: { event: IMPORT_FAILED_EVENT, createdAt: { gte: startedAt } },
  });
});

test.afterAll(async () => {
  await db.$disconnect();
});

/** Sets the language directly as a cookie; the browser context of each test is separate. */
async function useLocale(page: Page, locale: string) {
  await page
    .context()
    .addCookies([{ name: LOCALE_COOKIE, value: locale, url: "http://127.0.0.1:3002" }]);
}

test('The language can be switched to German under "Help & information"', async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.getByRole("combobox", { name: "Language" }).selectOption("de");

  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.getByRole("heading", { name: "Übersicht", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hilfe & Informationen" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Zertifikatsübersicht" })).toBeVisible();
});

test("The selected language is kept when changing pages and can be switched back", async ({
  page,
}) => {
  await useLocale(page, "de");
  await page.goto("/domains");

  await expect(page.getByRole("textbox", { name: "Domains durchsuchen" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Sprache" })).toHaveValue("de");

  await page.getByRole("combobox", { name: "Sprache" }).selectOption("en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("textbox", { name: "Search domains" })).toBeVisible();
});

test("Messages from the server appear in the selected language", async ({ page }) => {
  await useLocale(page, "de");
  await page.goto("/settings");

  await page.locator('input[type="file"]').setInputFiles({
    name: "certwatch-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from("not JSON"),
  });

  // Next.js renders its own empty route announcer with role="alert".
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Backup ungültig: Die Datei enthält kein gültiges JSON." }),
  ).toBeVisible();
});

test("An unknown language value in the cookie gives the English interface", async ({ page }) => {
  await useLocale(page, "fr");
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
});

test.describe("on narrow screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("The language can be switched in the header on mobile", async ({ page }) => {
    await page.goto("/");
    // The sidebar with its selection is hidden on mobile; the header is visible.
    const select = page.getByRole("banner").getByRole("combobox", { name: "Language" });
    await expect(select).toBeVisible();

    await select.selectOption("de");

    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(
      page.getByRole("navigation", { name: "Mobile Navigation" }).getByRole("link", {
        name: "Übersicht",
      }),
    ).toBeVisible();
  });
});
