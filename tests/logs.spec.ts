import { expect, test } from "@playwright/test";
import "dotenv/config";
import { db } from "../src/lib/db";

test("Log paging reloads only the list, and deleting uses a dialog", async ({ page }) => {
  const startedAt = new Date();
  const marker = `paging-${Date.now()}`;
  await db.auditLog.createMany({
    data: Array.from({ length: 11 }, (_, i) => ({
      level: "info",
      source: "system",
      event: marker,
      message: `${marker}-${i}`,
    })),
  });
  try {
    await page.goto(`/logs?q=${marker}`);
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await page.getByLabel("Delete automatically after days").fill("42");
    const reloads: string[] = [];
    page.on("request", (request) => {
      // Next.js synchronises the browser history through internal RSC requests.
      // Only a new HTML document request would be a real page reload here.
      if (request.isNavigationRequest() && request.resourceType() === "document")
        reloads.push(request.url());
    });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByLabel("Delete automatically after days")).toHaveValue("42");
    await page.goBack();
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Delete permanently", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await expect(page).toHaveURL(/page=1/);
    // The deletion itself leaves an entry with the name of the user.
    const trace = await db.auditLog.findFirst({
      where: { event: "logs.deleted", createdAt: { gte: startedAt } },
    });
    expect(trace?.username).toBeTruthy();
    await expect(page.getByLabel("Delete automatically after days")).toHaveValue("42");
    expect(reloads).toEqual([]);
  } finally {
    await db.auditLog.deleteMany({ where: { event: marker } });
  }
});

test.afterAll(async () => {
  await db.$disconnect();
});

test("Logs offer retention and confirmed deletion without a background refresh", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/logs");
  await expect(page.getByRole("heading", { name: "Manage logs" })).toBeVisible();
  await expect(page.getByLabel("Delete automatically after days")).toHaveAttribute("min", "0");
  await page.getByRole("button", { name: "Delete all logs", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("outside the current filter");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/logs") requests.push(request.url());
  });
  await page.clock.fastForward(31000);
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect.poll(() => requests.length).toBeGreaterThan(0);
});

test("The filter form searches by text and level and can be undone with Back", async ({ page }) => {
  const marker = `filter-${Date.now()}`;
  await db.auditLog.createMany({
    data: [
      { level: "info", source: "system", event: marker, message: `${marker}-info` },
      { level: "error", source: "system", event: marker, message: `${marker}-error` },
    ],
  });
  try {
    await page.goto("/logs");
    await page.getByRole("textbox", { name: "Search" }).fill(marker);
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await expect(page).toHaveURL(new RegExp(`q=${marker}`));

    await page.getByLabel("Entries").selectOption({ label: "Errors only" });
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr")).toContainText(`${marker}-error`);
    await expect(page).toHaveURL(/level=error/);

    // Every filter is a history entry of its own; Back restores both list and form.
    await page.goBack();
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await expect(page.getByLabel("Entries")).toHaveValue("");
  } finally {
    await db.auditLog.deleteMany({ where: { event: marker } });
  }
});

test("The scheduler page refreshes only on request", async ({ page }) => {
  await page.clock.install();
  await page.goto("/scheduler");
  await expect(page.getByRole("button", { name: "Refresh", exact: true })).toBeVisible();
  const requests: string[] = [];
  page.on("request", (request) => {
    // Depending on timing, Next.js triggers the sidebar's prefetch only when the clock is advanced;
    // it does not refresh the page and carries the header "next-router-prefetch".
    const isPrefetch = request.headers()["next-router-prefetch"] === "1";
    if (
      !isPrefetch &&
      request.url().includes("_rsc=") &&
      new URL(request.url()).pathname === "/scheduler"
    )
      requests.push(request.url());
  });
  await page.clock.fastForward(31000);
  expect(requests).toEqual([]);
});
