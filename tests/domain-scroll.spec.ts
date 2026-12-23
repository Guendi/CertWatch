import "dotenv/config";
import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";

test("A scrolled list stays clipped when filters change and its header sits flush", async ({
  page,
}) => {
  const prefix = `scroll-${Date.now()}-`;
  await db.domain.createMany({
    data: Array.from({ length: 12 }, (_, index) => ({ hostname: `${prefix}${index}.invalid` })),
  });
  try {
    await page.addInitScript(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const transition = start(update);
        void transition.ready
          .then(() => {
            const duration = getComputedStyle(
              document.documentElement,
              "::view-transition-group(active-filter)",
            ).animationDuration;
            document.body.dataset.filterDuration = duration;
            document.body.dataset.listClip = getComputedStyle(
              document.documentElement,
              "::view-transition-group(domain-viewport)",
            ).overflow;
          })
          .catch(() => {
            document.body.dataset.transitionError = "true";
          });
        return transition;
      };
    });
    await page.goto("/domains");
    await page.getByRole("textbox", { name: "Search domains" }).fill(prefix);
    const region = page.getByRole("region", { name: "Domain list", exact: true });
    // Count only domains; group headings are table rows of their own.
    const domainRows = region.locator("tbody.domain-group > tr");
    await expect(domainRows).toHaveCount(12);
    await region.evaluate((node) => {
      node.scrollTop = 350;
    });
    const measurements = await region.evaluate((node) => {
      const top = node.getBoundingClientRect().top;
      return {
        delta: node.querySelector("thead")!.getBoundingClientRect().top - top,
        scroll: node.scrollTop,
        namedRows: [...node.querySelectorAll("tbody tr")].filter(
          (row) => getComputedStyle(row).viewTransitionName !== "none",
        ).length,
      };
    });
    expect(measurements.scroll).toBeGreaterThan(0);
    expect(Math.abs(measurements.delta)).toBeLessThan(0.1);
    expect(measurements.namedRows).toBe(0);
    const filters = page.getByRole("group", { name: "Filter domains by status" });
    await page
      .getByRole("region", { name: "Certificate overview" })
      .getByRole("button")
      .nth(1)
      .click();
    await expect(domainRows).toHaveCount(0);
    await expect(page.locator("body")).toHaveAttribute("data-filter-duration", "0.28s");
    await expect(page.locator("body")).toHaveAttribute("data-list-clip", "clip");
    await filters.getByRole("button", { name: /All domains/ }).click();
    await expect(domainRows).toHaveCount(12);
    await expect(page.locator("body")).not.toHaveAttribute("data-transition-error", "true");
  } finally {
    await db.domain.deleteMany({ where: { hostname: { startsWith: prefix } } });
  }
});

test.afterAll(async () => {
  await db.$disconnect();
});
