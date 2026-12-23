import { expect, test } from "@playwright/test";

// The UI tests read existing domains but do not change any stored entries.
test("Search, status filter and sorting remain usable", async ({ page }) => {
  await page.goto("/domains");
  await expect(page.getByRole("heading", { name: "Certificates at a glance." })).toBeVisible();
  const originalRows = await page.locator("tbody tr").count();

  await page.getByRole("textbox", { name: "Search domains" }).fill("no-match.invalid");
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search domains" }).fill("");
  await expect(page.locator("tbody tr")).toHaveCount(originalRows);

  const filterGroup = page.getByRole("group", { name: "Filter domains by status" });
  await filterGroup.getByRole("button", { name: "Errors", exact: true }).click();
  await expect(filterGroup.getByRole("button", { name: "Errors", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await filterGroup.getByRole("button", { name: /All domains/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(originalRows);

  await page.getByRole("button", { name: "REMAINING" }).click();
  await expect(page.getByRole("columnheader", { name: "REMAINING" })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
});

test("The domain form validates input and keeps the focus in the dialog", async ({ page }) => {
  await page.goto("/domains");
  const opener = page.getByRole("button", { name: "Add domain", exact: true });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Add domain" });
  const input = dialog.getByRole("textbox", { name: "Domain name" });
  await expect(input).toBeFocused();

  // Loopback is rejected before any database access or TLS connection; the server's message
  // appears directly at the field and the focus returns there.
  await input.fill("127.0.0.1");
  await dialog.getByRole("button", { name: "Add domain", exact: true }).click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(/public domain/);
  await expect(input).toBeFocused();

  await dialog.getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Add domain", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test("Help can be opened and closed", async ({ page }) => {
  await page.goto("/domains");
  await page.getByRole("button", { name: "Help & information" }).click();
  await expect(page.getByRole("dialog")).toContainText("Page views do not trigger checks");
  await page.getByRole("button", { name: "Got it" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("The mobile view keeps the key figures and the domain form", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/domains");
  await expect(page.getByRole("complementary")).not.toBeVisible();
  const stats = page.getByRole("region", { name: "Certificate overview" });
  await expect(stats.getByRole("button")).toHaveCount(4);
  await page.getByRole("button", { name: "Add domain", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Domain name" })).toBeFocused();
});
