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

test("A missing group can be created while adding a user without losing the input", async ({
  page,
}) => {
  const username = `${E2E_USER_PREFIX}inline-group`;
  const groupName = `${E2E_USER_PREFIX}inline`;
  await page.goto("/users");
  await page.getByRole("button", { name: "Create user" }).click();
  const userDialog = page.getByRole("dialog", { name: "Create user" });
  const groupDialog = page.getByRole("dialog", { name: "Create group" });
  await userDialog.getByLabel("Username").fill(username);
  await userDialog.getByLabel("Email", { exact: true }).fill(`${username}@example.test`);
  await userDialog.getByLabel("Password", { exact: true }).fill(E2E_USER_PASSWORD);
  await userDialog.getByLabel("Repeat password").fill(E2E_USER_PASSWORD);

  await userDialog.getByRole("button", { name: "Create" }).click();
  await expect(userDialog.getByLabel("Group")).toBeFocused();
  await expect(userDialog.getByLabel("Group")).toHaveAccessibleDescription(
    "Please choose a group.",
  );

  await userDialog.getByRole("button", { name: "New group" }).click();
  await page.keyboard.press("Escape");
  await expect(groupDialog).toHaveCount(0);
  await expect(userDialog).toBeVisible();

  await userDialog.getByRole("button", { name: "New group" }).click();
  await groupDialog.getByLabel("Name").fill(groupName);
  await groupDialog.getByLabel("Read logs").check();
  await groupDialog.getByRole("button", { name: "Create" }).click();
  await expect(groupDialog).toHaveCount(0);
  await expect(userDialog.getByLabel("Group").locator("option:checked")).toHaveText(groupName);
  await expect(userDialog.getByLabel("Username")).toHaveValue(username);
  await expect(page.locator("#dashboard-shell")).toHaveAttribute("inert");

  await userDialog.getByRole("button", { name: "Create" }).click();
  await expect(statusMessage(page)).toHaveText(`User ${username} was created.`);
  await expect(page.getByRole("listitem").filter({ hasText: username })).toContainText(
    `${groupName}: Read logs`,
  );
});

test("The search narrows the user list, whose rows have no lines at the sides", async ({
  page,
}) => {
  const username = `${E2E_USER_PREFIX}searched`;
  await createUserViaDialog(page, { username });
  const search = page.getByRole("textbox", { name: "Search users" });
  const ownRow = page.getByRole("listitem").filter({ hasText: "e2e-admin" });
  await expect(ownRow).toHaveCSS("border-left-style", "none");

  await search.fill(username.toUpperCase());
  await expect(page.getByRole("listitem").filter({ hasText: username })).toBeVisible();
  await expect(ownRow).toHaveCount(0);

  await search.fill("no-such-user");
  await expect(page.getByText("No matching users.")).toBeVisible();
});
