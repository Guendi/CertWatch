import "dotenv/config";
import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";

test("Creating, renaming and deleting groups in the settings, moving their domains", async ({
  page,
}) => {
  const stamp = Date.now();
  const [first, renamed, target] = [`Old ${stamp}`, `New ${stamp}`, `Target ${stamp}`];
  const hostname = `settings-group-${stamp}.invalid`;
  try {
    await page.goto("/backup");
    await expect(page).toHaveURL(/\/settings$/);
    await page.getByRole("tab", { name: "Groups", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Groups" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page).toHaveURL(/tab=groups/);

    await page.getByRole("button", { name: "New group" }).click();
    let dialog = page.getByRole("dialog", { name: "New group" });
    await dialog.getByLabel("Group name").fill(first);
    await dialog.getByRole("button", { name: "Create" }).click();
    await expect(dialog).toHaveCount(0);
    await db.domain.create({ data: { hostname, groupName: first } });
    await page.reload();

    await page.getByRole("button", { name: `Rename ${first}` }).click();
    dialog = page.getByRole("dialog", { name: "Rename group" });
    await dialog.getByLabel("Group name").fill(renamed);
    await dialog.getByRole("button", { name: "Rename" }).click();
    await expect(dialog).toHaveCount(0);
    expect((await db.domain.findUniqueOrThrow({ where: { hostname } })).groupName).toBe(renamed);

    await page.getByRole("button", { name: `Delete ${renamed}` }).click();
    dialog = page.getByRole("dialog", { name: "Delete group?" });
    await dialog.getByLabel("Assigned domains").selectOption({ label: "Move to a new group …" });
    await dialog.getByRole("textbox", { name: "New group" }).fill(target);
    await dialog.getByRole("button", { name: "Delete group" }).click();
    await expect(dialog).toHaveCount(0);
    expect((await db.domain.findUniqueOrThrow({ where: { hostname } })).groupName).toBe(target);
    expect(await db.domainGroup.findUnique({ where: { name: renamed } })).toBeNull();
  } finally {
    await db.domain.deleteMany({ where: { hostname } });
    await db.domainGroup.deleteMany({ where: { name: { in: [first, renamed, target] } } });
  }
});

test.afterAll(async () => {
  await db.$disconnect();
});
