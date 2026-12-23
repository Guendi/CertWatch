import { expect, test, type Page } from "@playwright/test";

/** Tab of the settings page, found by its label. */
function tab(page: Page, name: string) {
  return page.getByRole("tab", { name, exact: true });
}

test("A direct link opens the Groups tab, without a parameter Import / export comes first", async ({
  page,
}) => {
  await page.goto("/settings?tab=groups");
  await expect(tab(page, "Groups")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Groups" })).toBeVisible();

  await page.goto("/settings");
  await expect(tab(page, "Import / export")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Import / export" })).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Groups" })).toBeHidden();
});

test("Tabs can be switched with the keyboard and keep the URL up to date", async ({ page }) => {
  await page.goto("/settings");
  await tab(page, "Import / export").focus();

  // Right arrow: the next tab is selected and focused, and the URL can still be linked to.
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Groups")).toBeFocused();
  await expect(tab(page, "Groups")).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/\/settings\?tab=groups$/);

  // The "Internal targets" tab comes after the groups.
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Internal targets")).toBeFocused();
  await expect(page).toHaveURL(/\/settings\?tab=internal$/);
  // At the end, the arrow wraps around to the first tab.
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Import / export")).toBeFocused();
  await expect(page).toHaveURL(/\/settings$/);

  // End and Home jump straight to the edges.
  await page.keyboard.press("End");
  await expect(tab(page, "Internal targets")).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tab(page, "Import / export")).toBeFocused();
});

test("Only the active tab is in the tab order", async ({ page }) => {
  await page.goto("/settings");

  await expect(tab(page, "Import / export")).toHaveAttribute("tabindex", "0");
  await expect(tab(page, "Groups")).toHaveAttribute("tabindex", "-1");
});
