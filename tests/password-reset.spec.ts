import { expect, test } from "@playwright/test";
import { E2E_USER_PREFIX } from "./support/e2e-accounts";
import { issueResetToken } from "./support/run-seed";
import { SIGNED_OUT, signedInAs, signIn } from "./support/sign-in";
import { createUserViaDialog, E2E_USER_PASSWORD } from "./support/user-dialog";
import { statusMessage } from "./support/status";

const NEW_PASSWORD = "a password set through the link";
const INVALID_LINK = "The link is invalid, expired or has already been used.";

test.describe("signed out", () => {
  test.use({ storageState: SIGNED_OUT });

  test('The sign-in page links to "Forgot your password?", and without mail set up that page says so', async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot your password?" }).click();

    await expect(page).toHaveURL("/forgot-password");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Resetting by email is not set up. Please contact an administrator.",
    );
    await page.getByRole("link", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("An unknown or missing link shows the notice and offers a new one", async ({ page }) => {
    await page.goto("/reset-password?token=does-not-exist");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(INVALID_LINK);

    await page.goto("/reset-password");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(INVALID_LINK);
    await page.getByRole("link", { name: "Request a new link" }).click();
    await expect(page).toHaveURL("/forgot-password");
  });
});

test("A user sets a new password with the link, which works only once", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}reset`;
  await createUserViaDialog(admin, { username });
  const otherDevice = await signedInAs(browser, baseURL, username);
  const resetPath = `/reset-password?token=${issueResetToken(username)}`;

  const visitor = await browser.newContext({ baseURL, storageState: SIGNED_OUT });
  const page = await visitor.newPage();
  await page.goto(resetPath);
  await page.getByLabel("New password").fill(NEW_PASSWORD);
  await page.getByLabel("Repeat password").fill("something else entirely");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByLabel("Repeat password")).toHaveAccessibleDescription(
    "The passwords do not match.",
  );

  await page.getByLabel("Repeat password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(statusMessage(page)).toHaveText(
    "The password has been changed. You can now sign in.",
  );

  await otherDevice.page.goto("/");
  await expect(otherDevice.page).toHaveURL(/\/login$/);
  await signIn(page, username, E2E_USER_PASSWORD);
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, username, NEW_PASSWORD);
  await expect(page).toHaveURL("/");

  await page.context().clearCookies();
  await page.goto(resetPath);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(INVALID_LINK);

  await visitor.close();
  await otherDevice.context.close();
});
