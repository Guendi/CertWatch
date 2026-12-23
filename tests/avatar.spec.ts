import { expect, test } from "@playwright/test";
import { E2E_USER_PREFIX } from "./support/e2e-accounts";
import { signedInAs } from "./support/sign-in";
import { createUserViaDialog } from "./support/user-dialog";
import { statusMessage } from "./support/status";

/** Smallest valid PNG (1 × 1 pixel); the browser crops it to 256 × 256. */
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";

test("The profile picture can be chosen and removed and appears at the bottom left", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}profile-picture`;
  await createUserViaDialog(admin, { username });
  const { context, page } = await signedInAs(browser, baseURL, username);
  // The dev server compiles the route on first access and reloads open pages while doing so.
  expect((await page.request.get("/api/avatar")).status()).toBe(404);

  await page.goto("/account");
  const sidebar = page.getByRole("complementary");
  await expect(sidebar.locator("img")).toHaveCount(0);
  await page.getByLabel("Image file for the profile picture").setInputFiles({
    name: "profile.png",
    mimeType: "image/png",
    buffer: Buffer.from(PNG_BASE64, "base64"),
  });

  await expect(statusMessage(page)).toHaveText("The profile picture was saved.");
  await expect(sidebar.locator('img[src^="/api/avatar"]')).toBeVisible();
  const image = await page.request.get("/api/avatar");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toMatch(/^image\/(webp|png)$/);
  expect(image.headers()["x-content-type-options"]).toBe("nosniff");
  await expect(page.getByRole("button", { name: "Change picture" })).toBeVisible();

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(statusMessage(page)).toHaveText("The profile picture was removed.");
  await expect(sidebar.locator("img")).toHaveCount(0);
  expect((await page.request.get("/api/avatar")).status()).toBe(404);
  await context.close();
});

test("A file that is not a picture is rejected without saving anything", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}not-a-picture`;
  await createUserViaDialog(admin, { username });
  const { context, page } = await signedInAs(browser, baseURL, username);

  await page.goto("/account");
  await page.getByLabel("Image file for the profile picture").setInputFiles({
    name: "fake.png",
    mimeType: "image/png",
    buffer: Buffer.from("<script>alert(1)</script>"),
  });

  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "The file could not be read as a picture.",
  );
  expect((await page.request.get("/api/avatar")).status()).toBe(404);
  await context.close();
});

test("The profile picture can only be retrieved when signed in", async ({ browser, baseURL }) => {
  const visitor = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });

  expect((await visitor.request.get("/api/avatar")).status()).toBe(401);
  await visitor.close();
});
