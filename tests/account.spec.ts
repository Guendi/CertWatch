import { expect, test, type Browser, type Page } from "@playwright/test";
import { E2E_USER_PREFIX } from "./support/e2e-accounts";
import { signedInAs, signIn } from "./support/sign-in";
import { createUserViaDialog, E2E_USER_PASSWORD } from "./support/user-dialog";
import { statusMessage } from "./support/status";

const NEW_PASSWORD = "another long password";

/** Creates an account as administrator and signs it in within its own browser context. */
async function accountOwner(
  admin: Page,
  browser: Browser,
  baseURL: string | undefined,
  name: string,
) {
  const username = `${E2E_USER_PREFIX}${name}`;
  await createUserViaDialog(admin, { username });
  return { username, ...(await signedInAs(browser, baseURL, username)) };
}

const emailForm = (page: Page) => page.getByRole("region", { name: "Email address" });
const passwordForm = (page: Page) => page.getByRole("region", { name: "Change password" });

test("My account can be reached from the sidebar and validates input at the field", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const { context, page } = await accountOwner(admin, browser, baseURL, "account-fields");

  await page.getByRole("complementary").getByRole("link", { name: "My account" }).click();
  await expect(page).toHaveURL("/account");
  const posts: string[] = [];
  // Count only requests to the app; browser extensions send their own.
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().startsWith(baseURL ?? ""))
      posts.push(request.url());
  });

  const form = passwordForm(page);
  await form.getByRole("button", { name: "Change password" }).click();
  const current = form.getByLabel("Current password");
  await expect(current).toBeFocused();
  await expect(current).toHaveAttribute("aria-invalid", "true");

  await current.fill(E2E_USER_PASSWORD);
  await form.getByLabel("New password").fill(NEW_PASSWORD);
  await form.getByLabel("Repeat password").fill("something else entirely");
  await form.getByRole("button", { name: "Change password" }).click();
  await expect(form.getByLabel("Repeat password")).toHaveAccessibleDescription(
    "The passwords do not match.",
  );
  expect(posts).toEqual([]);
  await context.close();
});

test("Changing the email address requires the current password and then applies to sign-in", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const { username, context, page } = await accountOwner(admin, browser, baseURL, "account-email");
  const newEmail = `${username}-new@example.test`;
  await page.goto("/account");
  const form = emailForm(page);
  await expect(form.getByLabel("Email", { exact: true })).toHaveValue(`${username}@example.test`);

  await form.getByLabel("Email", { exact: true }).fill(newEmail);
  await form.getByLabel("Current password").fill("a wrong password");
  await form.getByRole("button", { name: "Save email" }).click();
  await expect(form.getByLabel("Current password")).toHaveAccessibleDescription(
    "The current password is incorrect.",
  );

  await form.getByLabel("Current password").fill(E2E_USER_PASSWORD);
  await form.getByRole("button", { name: "Save email" }).click();
  await expect(statusMessage(page)).toHaveText("The email address has been saved.");
  await expect(form.getByLabel("Current password")).toHaveValue("");

  const visitor = await signedInAs(browser, baseURL, newEmail);
  await visitor.context.close();
  await context.close();
});

test("Changing the password signs out other sessions and replaces the old password", async ({
  page: admin,
  browser,
  baseURL,
}) => {
  const { username, context, page } = await accountOwner(
    admin,
    browser,
    baseURL,
    "account-password",
  );
  const otherDevice = await signedInAs(browser, baseURL, username);
  await page.goto("/account");

  const form = passwordForm(page);
  await form.getByLabel("Current password").fill(E2E_USER_PASSWORD);
  await form.getByLabel("New password").fill(NEW_PASSWORD);
  await form.getByLabel("Repeat password").fill(NEW_PASSWORD);
  await form.getByRole("button", { name: "Change password" }).click();
  await expect(statusMessage(page)).toHaveText(
    "The password has been changed. Other sessions were signed out.",
  );

  await page.reload();
  await expect(page).toHaveURL("/account");
  await otherDevice.page.goto("/");
  await expect(otherDevice.page).toHaveURL(/\/login$/);

  await signIn(otherDevice.page, username, E2E_USER_PASSWORD);
  await expect(otherDevice.page).toHaveURL(/\/login$/);
  await signIn(otherDevice.page, username, NEW_PASSWORD);
  await expect(otherDevice.page).toHaveURL("/");

  await otherDevice.context.close();
  await context.close();
});
