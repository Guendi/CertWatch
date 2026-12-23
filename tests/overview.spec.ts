import { expect, test } from "@playwright/test";

// The overview only reads existing data and does not change any stored entries.
test("The overview shows key figures and system status as links", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Certificate overview" }).getByRole("link"),
  ).toHaveCount(4);
  const system = page.getByRole("region", { name: "System status" });
  await expect(system.getByRole("link")).toHaveCount(3);
  await expect(system.getByRole("link", { name: /Email delivery/ })).toContainText(
    /Configured|Not configured/,
  );
  await expect(system.getByRole("link", { name: /Next scheduler run/ })).toContainText("Last:");
});

test("Cards navigate to their target page with a view transition", async ({ page }) => {
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      void transition.ready.then(() => {
        document.body.dataset.pageTransitions = String(
          Number(document.body.dataset.pageTransitions ?? 0) + 1,
        );
      });
      return transition;
    };
  });
  await page.goto("/");
  await page
    .getByRole("region", { name: "System status" })
    .getByRole("link", { name: /Logs/ })
    .click();
  await expect(page).toHaveURL(/\/logs$/);
  await expect(page.locator("body")).toHaveAttribute("data-page-transitions", /[1-9]/);

  await page.goto("/");
  await page
    .getByRole("region", { name: "Certificate overview" })
    .getByRole("link", { name: /Valid certificates/ })
    .click();
  await expect(page).toHaveURL(/\/domains\?filter=valid$/);
  // The filter from the URL is preselected in the domain list.
  await expect(
    page
      .getByRole("group", { name: "Filter domains by status" })
      .getByRole("button", { name: /Valid/ }),
  ).toHaveAttribute("aria-pressed", "true");
});
