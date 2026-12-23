import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { db } from "../src/lib/db";

/** Events that these tests create in the audit log and remove afterwards. */
const BACKUP_EVENTS = ["backup.exported", "backup.import.failed"];

let startedAt: Date;

test.beforeEach(() => {
  startedAt = new Date();
});

test.afterEach(async () => {
  // Delete only the backup entries created by this test run, no other logs.
  await db.auditLog.deleteMany({
    where: { event: { in: BACKUP_EVENTS }, createdAt: { gte: startedAt } },
  });
});

test.afterAll(async () => {
  await db.$disconnect();
});

/** Chooses a file in the hidden file field of the import button. */
async function chooseBackupFile(page: Page, contents: string | Buffer) {
  await page.locator('input[type="file"]').setInputFiles({
    name: "certwatch-backup.json",
    mimeType: "application/json",
    buffer: Buffer.isBuffer(contents) ? contents : Buffer.from(contents),
  });
}

test("Export returns an uncached JSON file with all domains", async ({ page }) => {
  const response = await page.request.get("/api/backup");
  const backup = await response.json();

  expect(response.status()).toBe(200);
  expect(response.headers()["content-disposition"]).toMatch(
    /attachment; filename="certwatch-backup-\d{4}-\d{2}-\d{2}\.json"/,
  );
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(backup.format).toBe("certwatch-backup");
  expect(backup.domains).toHaveLength(await db.domain.count());
});

test("An invalid file is rejected without a dialog and reported as an error", async ({ page }) => {
  await page.goto("/settings");

  await chooseBackupFile(page, "not JSON");

  // Next.js renders its own empty route announcer with role="alert".
  await expect(page.getByRole("alert").filter({ hasText: "Invalid backup" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("A backup larger than 1 MB reaches the server and is validated", async ({ page }) => {
  const backup = await (await page.request.get("/api/backup")).text();
  await page.goto("/settings");

  // Trailing whitespace is valid JSON and only makes the file larger.
  await chooseBackupFile(page, backup + " ".repeat(4_000_000));

  const dialog = page.getByRole("dialog", { name: "Import backup?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
});

test("A valid backup asks before replacing; cancelling changes nothing", async ({ page }) => {
  const domainsBefore = await db.domain.count();
  const backup = await (await page.request.get("/api/backup")).body();
  await page.goto("/settings");

  await chooseBackupFile(page, backup);

  const dialog = page.getByRole("dialog", { name: "Import backup?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("will be replaced by the contents of the backup");
  // Destructive action: the focus starts on "Cancel", not on "Import".
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();

  await dialog.getByRole("button", { name: "Cancel" }).click();

  await expect(dialog).toHaveCount(0);
  expect(await db.domain.count()).toBe(domainsBefore);
});
