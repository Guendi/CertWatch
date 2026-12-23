import { expect, test } from "@playwright/test";

test("Page changes animate only the content and start at the top", async ({ page }) => {
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      void transition.ready
        .then(() => {
          const sidebar = document.querySelector("aside");
          for (let node = sidebar; node; node = node.parentElement) {
            if (getComputedStyle(node).viewTransitionName !== "none")
              document.body.dataset.sidebarAnimated = "true";
          }
          document.body.dataset.pageTransitions = String(
            Number(document.body.dataset.pageTransitions ?? 0) + 1,
          );
        })
        .catch(() => {
          document.body.dataset.transitionError = "true";
        });
      return transition;
    };
  });
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Workspace", exact: true });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await menu.getByRole("link", { name: "Scheduler", exact: true }).click();
  await expect(page).toHaveURL(/\/scheduler$/);
  await expect(page.locator("body")).toHaveAttribute("data-page-transitions", /[1-9]/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await menu.getByRole("link", { name: "Email", exact: true }).click();
  await expect(page).toHaveURL(/\/mail$/);
  await expect(page.locator("body")).toHaveAttribute("data-page-transitions", /[1-9]/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
  await page.goBack();
  await expect(page).toHaveURL(/\/scheduler$/);
  await expect(page.locator("body")).toHaveAttribute("data-page-transitions", /[1-9]/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole("link", { name: "CertWatch home" }).click();
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-page-transitions", /[1-9]/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator("body")).not.toHaveAttribute("data-transition-error", "true");
  await expect(page.locator("body")).not.toHaveAttribute("data-sidebar-animated", "true");
});

test("Slow navigation shows loading feedback immediately", async ({ page }) => {
  await page.goto("/");
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/scheduler*", async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page
      .getByRole("navigation", { name: "Workspace", exact: true })
      .getByRole("link", { name: "Scheduler", exact: true })
      .click();
    const overlay = page.getByRole("status").filter({ hasText: "Loading page" });
    await expect(overlay).toBeVisible();
    const bounds = await overlay.boundingBox();
    expect(bounds).toEqual(
      await page
        .getByRole("navigation", { name: "Workspace", exact: true })
        .getByRole("link", { name: "Scheduler", exact: true })
        .boundingBox(),
    );
  } finally {
    release();
  }
  await expect(page.getByRole("heading", { name: "Scheduler", exact: true })).toBeVisible();
  await expect(page.getByText("Loading page …", { exact: true })).toHaveCount(0);
});

test("The lower filters switch directly, status cards use view transitions", async ({ page }) => {
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      void transition.ready
        .then(() => {
          document.body.dataset.completedTransitions = String(
            Number(document.body.dataset.completedTransitions ?? 0) + 1,
          );
        })
        .catch(() => {
          document.body.dataset.transitionError = "true";
        });
      return transition;
    };
  });
  await page.goto("/domains");
  await expect(page.getByRole("heading", { name: "Certificates at a glance." })).toBeVisible();
  const filters = page.getByRole("group", { name: "Filter domains by status" });
  await filters.getByRole("button", { name: "Errors", exact: true }).click();
  await expect(filters.getByRole("button", { name: "Errors", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("body")).not.toHaveAttribute("data-completed-transitions");
  await page
    .getByRole("region", { name: "Certificate overview" })
    .getByRole("button")
    .first()
    .click();
  await expect(page.locator("body")).toHaveAttribute("data-completed-transitions", "1");
  await expect(page.locator("body")).not.toHaveAttribute("data-transition-error", "true");
});

test("Filters remain usable without the View Transitions API", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "startViewTransition", { value: undefined });
  });
  await page.goto("/domains");
  const filters = page.getByRole("group", { name: "Filter domains by status" });
  await filters.getByRole("button", { name: "Errors", exact: true }).click();
  await expect(filters.getByRole("button", { name: "Errors", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await filters.getByRole("button", { name: /All domains/ }).click();
  await expect(filters.getByRole("button", { name: /All domains/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page
    .getByRole("navigation", { name: "Workspace", exact: true })
    .getByRole("link", { name: "Scheduler", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Scheduler", exact: true })).toBeVisible();
});

test("Help does not change background colours and uses a neutral overlay", async ({ page }) => {
  await page.goto("/domains");
  const cockpit = page.getByText("Your certificate cockpit", { exact: false });
  const footer = page.locator("#domain-list > div").last();
  const cockpitColor = await cockpit.evaluate((node) => getComputedStyle(node).backgroundColor);
  const footerColor = await footer.evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.getByRole("button", { name: "Help & information" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await expect(page.locator(".modal-backdrop")).toHaveCSS("opacity", "1");
  await expect(cockpit).toHaveCSS("background-color", cockpitColor);
  await expect(footer).toHaveCSS("background-color", footerColor);
  await expect(page.locator(".modal-backdrop")).toHaveCSS("backdrop-filter", "none");
  await page.screenshot({ path: ".artifacts/help-native-transitions.png" });
  await page.getByRole("button", { name: "Got it" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(cockpit).toHaveCSS("background-color", cockpitColor);
});
