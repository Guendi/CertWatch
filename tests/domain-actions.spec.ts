import "dotenv/config";
import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";
import { E2E_ADMIN } from "./support/e2e-accounts";
import { statusMessage } from "./support/status";

test("Adding domains and deleting them after confirmation without a page reload", async ({
  page,
}) => {
  const hostname = `animation-${Date.now()}.invalid`;
  const retained = await db.domain.create({ data: { hostname: `retained-${Date.now()}.invalid` } });
  try {
    await page.goto("/domains");
    const retainedRow = page.getByRole("row").filter({ hasText: retained.hostname });
    await expect(retainedRow).toBeVisible();
    await retainedRow.evaluate((node) => node.setAttribute("data-retained", "yes"));
    await page.evaluate(() => document.body.setAttribute("data-no-reload", "yes"));
    page.on("dialog", () => {
      throw new Error("Unexpected native browser dialog");
    });

    await page.getByRole("button", { name: "Add domain", exact: true }).click();
    const addDialog = page.getByRole("dialog", { name: "Add domain" });
    await addDialog.getByRole("textbox", { name: "Domain name" }).fill(hostname);
    await addDialog.getByRole("button", { name: "Add domain", exact: true }).click();
    await expect(addDialog).toHaveCount(0);
    await expect(statusMessage(page)).toContainText(`${hostname} has been added.`);
    const row = page.getByRole("row").filter({ hasText: hostname });
    await expect(row).toBeVisible();
    await expect(row).toContainText("Manual");
    const addedLog = await db.auditLog.findFirst({ where: { hostname, event: "domain.added" } });
    expect(addedLog?.source).toBe("manual");
    expect(addedLog?.ipAddress).toBeTruthy();
    expect(addedLog?.username).toBe(E2E_ADMIN.username);
    const errorLog = await db.auditLog.findFirst({ where: { hostname, event: "domain.checked" } });
    expect(errorLog?.level).toBe("error");
    await expect(retainedRow).toHaveAttribute("data-retained", "yes");

    await row.getByRole("button", { name: `Delete ${hostname}` }).click();
    const deleteDialog = page.getByRole("dialog", { name: "Remove domain?" });
    await expect(deleteDialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(row).toBeVisible();
    await expect(row.getByRole("button", { name: `Delete ${hostname}` })).toBeFocused();

    await row.getByRole("button", { name: `Delete ${hostname}` }).click();
    await deleteDialog.getByRole("button", { name: "Remove domain", exact: true }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(row).toHaveCount(0);
    await expect(statusMessage(page)).toContainText(`${hostname} has been removed.`);
    await expect(retainedRow).toHaveAttribute("data-retained", "yes");
    await expect(page.locator("body")).toHaveAttribute("data-no-reload", "yes");
    await expect(page.locator("#domain-list")).toBeFocused();
    await page.getByRole("button", { name: "Dismiss message" }).click();
    await expect(statusMessage(page)).toBeEmpty();
    await page.goto(`/logs?q=${hostname}&level=error&source=manual`);
    await expect(page.getByRole("heading", { name: "Logs", exact: true })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: hostname })).toContainText("Manual");
    await expect(page.getByRole("row").filter({ hasText: hostname })).toContainText("Error");
  } finally {
    await db.domain.deleteMany({ where: { hostname: { in: [hostname, retained.hostname] } } });
    await db.auditLog.deleteMany({ where: { hostname } });
  }
});

test("Dialogs remain usable with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const response = await page.goto("/domains");
  expect(response?.status(), "The domain list must load successfully").toBe(200);
  await page.getByRole("button", { name: "Add domain", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Domain name" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test.afterAll(async () => {
  await db.$disconnect();
});

test("Checking again reports the result for one domain and for all domains", async ({ page }) => {
  // ".invalid" never resolves, so every check reports a problem.
  const { hostname } = await db.domain.create({
    data: { hostname: `check-${Date.now()}.invalid` },
  });
  const result = page.locator("#domain-list").getByRole("alert");
  try {
    await page.goto("/domains");
    await page.getByRole("button", { name: `Check ${hostname} again` }).click();
    await expect(result).toContainText(`${hostname} has been checked: there is a problem`);

    await page.getByRole("button", { name: "Check all" }).click();
    await expect
      .poll(() => db.auditLog.count({ where: { hostname, event: "domain.checked" } }))
      .toBe(2);
    await expect(result).toContainText("has been checked: there is a problem");
  } finally {
    await db.domain.deleteMany({ where: { hostname } });
    await db.auditLog.deleteMany({ where: { hostname } });
  }
});
