import { expect, test } from "@playwright/test";
import { E2E_USER_PREFIX } from "./support/e2e-accounts";
import { signedInAs, signIn } from "./support/sign-in";
import { createUserViaDialog, E2E_USER_PASSWORD } from "./support/user-dialog";
import { statusMessage } from "./support/status";

const NEW_PASSWORD = "a password set by the admin";

test("User management offers neither email, password nor deletion for one's own account", async ({
  page,
}) => {
  await page.goto("/users");

  await expect(
    page.getByRole("button", { name: "Change role and group of e2e-admin" }),
  ).toBeVisible();
  for (const action of [
    "Change email address of e2e-admin",
    "Set password of e2e-admin",
    "Delete e2e-admin",
    "Lock e2e-admin",
  ])
    await expect(page.getByRole("button", { name: action })).toHaveCount(0);
});

test("An administrator changes the email address, then the new one applies to sign-in", async ({
  page,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}managed-email`;
  const newEmail = `${username}-new@example.test`;
  await createUserViaDialog(page, { username });

  await page.getByRole("button", { name: `Change email address of ${username}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email", { exact: true }).fill("broken");
  await dialog.getByRole("button", { name: "Save email" }).click();
  await expect(dialog.getByLabel("Email", { exact: true })).toHaveAccessibleDescription(
    "Please enter a valid email address.",
  );

  await dialog.getByLabel("Email", { exact: true }).fill(newEmail);
  await dialog.getByRole("button", { name: "Save email" }).click();
  await expect(statusMessage(page)).toHaveText(
    `The email address of ${username} has been changed.`,
  );
  await expect(page.getByText(newEmail)).toBeVisible();

  const visitor = await signedInAs(browser, baseURL, newEmail);
  await visitor.context.close();
});

test("An administrator sets a password, which ends the user's sessions", async ({
  page,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}managed-password`;
  await createUserViaDialog(page, { username });
  const device = await signedInAs(browser, baseURL, username);

  await page.getByRole("button", { name: `Set password of ${username}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
  await dialog.getByLabel("Repeat password").fill("something else entirely");
  await dialog.getByRole("button", { name: "Set password" }).click();
  await expect(dialog.getByLabel("Repeat password")).toHaveAccessibleDescription(
    "The passwords do not match.",
  );

  await dialog.getByLabel("Repeat password").fill(NEW_PASSWORD);
  await dialog.getByRole("button", { name: "Set password" }).click();
  await expect(statusMessage(page)).toHaveText(
    `The password of ${username} has been set and their sessions have ended.`,
  );

  await device.page.goto("/");
  await expect(device.page).toHaveURL(/\/login$/);
  await signIn(device.page, username, E2E_USER_PASSWORD);
  await expect(device.page).toHaveURL(/\/login$/);
  await signIn(device.page, username, NEW_PASSWORD);
  await expect(device.page).toHaveURL("/");
  await device.context.close();
});

test("An administrator deletes a user after confirmation, which ends the user's session", async ({
  page,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}managed-delete`;
  await createUserViaDialog(page, { username });
  const device = await signedInAs(browser, baseURL, username);

  await page.getByRole("button", { name: `Delete ${username}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText(username, { exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Delete ${username}` }).click();
  await dialog.getByRole("button", { name: "Delete user" }).click();
  await expect(statusMessage(page)).toHaveText(`User ${username} has been deleted.`);
  await expect(page.getByText(username, { exact: true })).toHaveCount(0);

  await device.page.goto("/");
  await expect(device.page).toHaveURL(/\/login$/);
  await signIn(device.page, username, E2E_USER_PASSWORD);
  await expect(device.page).toHaveURL(/\/login$/);
  await device.context.close();
});

test("An administrator locks a user with the lock button and unlocks them again", async ({
  page,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}managed-lock`;
  await createUserViaDialog(page, { username });
  const device = await signedInAs(browser, baseURL, username);

  await page.getByRole("button", { name: `Lock ${username}`, exact: true }).click();
  await expect(statusMessage(page)).toHaveText(
    `${username} has been locked and signed out everywhere.`,
  );
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: username })
      .getByText("Locked until an administrator unlocks"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: `Lock ${username}`, exact: true })).toHaveCount(0);

  await device.page.goto("/");
  await expect(device.page).toHaveURL(/\/login$/);
  await signIn(device.page, username, E2E_USER_PASSWORD);
  await expect(device.page).toHaveURL(/\/login$/);

  await page.getByRole("button", { name: `Unlock ${username}` }).click();
  await expect(statusMessage(page)).toHaveText(`${username} has been unlocked.`);
  await expect(page.getByRole("button", { name: `Lock ${username}`, exact: true })).toBeVisible();

  await signIn(device.page, username, E2E_USER_PASSWORD);
  await expect(device.page).toHaveURL("/");
  await device.context.close();
});
