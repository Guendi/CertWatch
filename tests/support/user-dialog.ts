import { expect, type Page } from "@playwright/test";
import { E2E_GROUPS } from "./e2e-accounts";
import { statusMessage } from "./status";

/** Password of the accounts that tests create through the dialog. */
export const E2E_USER_PASSWORD = "a very long test password";

interface NewUser {
  username: string;
  /** Name of the permission group; defaults to the group without permissions. */
  group?: string;
}

/** Creates a user through "Create user", just as an administrator does. */
export async function createUserViaDialog(
  page: Page,
  { username, group = E2E_GROUPS.readOnly.name }: NewUser,
) {
  await page.goto("/users");
  await page.getByRole("button", { name: "Create user" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Username").fill(username);
  await dialog.getByLabel("Email", { exact: true }).fill(`${username}@example.test`);
  await dialog.getByLabel("Password", { exact: true }).fill(E2E_USER_PASSWORD);
  await dialog.getByLabel("Repeat password").fill(E2E_USER_PASSWORD);
  await dialog.getByLabel("Group").selectOption({ label: group });
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(statusMessage(page)).toHaveText(`User ${username} was created.`);
}
