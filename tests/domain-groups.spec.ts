import "dotenv/config";
import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";

test("Creating, selecting and expanding groups and changing the assignment", async ({ page }) => {
  const stamp = Date.now();
  const group = `Server ${stamp}`;
  const hostname = `group-${stamp}.invalid`;
  const existing = await db.domain.create({ data: { hostname: `existing-${stamp}.invalid` } });
  try {
    await page.goto("/domains");
    await page.getByRole("button", { name: "Add domain", exact: true }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Domain name").fill(hostname);
    await dialog.getByRole("button", { name: "Add new group" }).click();
    await dialog.getByRole("textbox", { name: "New group", exact: true }).fill(group);
    await dialog.getByRole("button", { name: "Add domain", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const header = page.getByRole("button", { name: `${group} 1 domain`, exact: true });
    await expect(header).toHaveAttribute("aria-expanded", "true");
    await header.click();
    await expect(page.getByRole("link", { name: hostname, exact: true })).toBeHidden();
    await header.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("link", { name: hostname, exact: true })).toBeVisible();

    await page.getByRole("button", { name: `Edit ${existing.hostname}` }).click();
    dialog = page.getByRole("dialog", { name: "Edit domain" });
    await expect(dialog.getByLabel("Group / server")).toBeFocused();
    await dialog.getByLabel("Group / server").selectOption(group);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole("button", { name: `${group} 2 domains`, exact: true }),
    ).toBeVisible();
    await page.getByRole("textbox", { name: "Search domains" }).fill(group);
    await expect(page.getByRole("link", { name: existing.hostname, exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Edit ${existing.hostname}` }).click();
    await page.getByLabel("Group / server").selectOption("");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: existing.hostname, exact: true })).toHaveCount(0);
    expect(
      (await db.domain.findUniqueOrThrow({ where: { id: existing.id } })).groupName,
    ).toBeNull();
    expect((await db.domain.findUniqueOrThrow({ where: { hostname } })).groupName).toBe(group);
  } finally {
    await db.domain.deleteMany({ where: { hostname: { in: [hostname, existing.hostname] } } });
    await db.domainGroup.deleteMany({ where: { name: group } });
    await db.auditLog.deleteMany({ where: { hostname: { in: [hostname, existing.hostname] } } });
  }
});

test.afterAll(async () => {
  await db.$disconnect();
});
