import { expect, test, type Page } from "@playwright/test";
import { E2E_GROUPS, E2E_USER_PREFIX } from "./support/e2e-accounts";
import { signedInAs } from "./support/sign-in";
import { createUserViaDialog } from "./support/user-dialog";
import { statusMessage } from "./support/status";

const GROUP_NAME = `${E2E_USER_PREFIX}group-ui`;
const SHARED_GROUP_NAME = `${E2E_USER_PREFIX}group-shared`;

/** Creates a group through "Create group" and additionally grants it the given permissions. */
async function createGroupViaDialog(page: Page, name: string, permissions: string[] = []) {
  await page.goto("/permission-groups");
  await page.getByRole("button", { name: "Create group" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill(name);
  for (const permission of permissions) await dialog.getByLabel(permission).check();
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(statusMessage(page)).toHaveText(`Group ${name} was created.`);
}

test("A group needs a unique name, errors appear at the field", async ({ page }) => {
  await page.goto("/permission-groups");
  await page.getByRole("button", { name: "Create group" }).click();
  const dialog = page.getByRole("dialog");
  const name = dialog.getByLabel("Name");

  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Please enter a name.");

  await name.fill(GROUP_NAME);
  await dialog.getByLabel("Read logs").check();
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(statusMessage(page)).toHaveText(`Group ${GROUP_NAME} was created.`);
  const row = page.getByRole("listitem").filter({ hasText: GROUP_NAME });
  await expect(row).toContainText("Read logs");
  await expect(row).toContainText("0 users");

  await page.getByRole("button", { name: "Create group" }).click();
  await dialog.getByLabel("Name").fill(GROUP_NAME);
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(dialog.getByLabel("Name")).toHaveAccessibleDescription(
    "A group with this name already exists.",
  );
});

test("Changes to a group apply immediately, and a group with members cannot be deleted", async ({
  page,
  browser,
  baseURL,
}) => {
  const username = `${E2E_USER_PREFIX}group-member`;
  await createGroupViaDialog(page, SHARED_GROUP_NAME, ["Read logs"]);
  await createUserViaDialog(page, { username, group: SHARED_GROUP_NAME });
  const member = await signedInAs(browser, baseURL, username);
  await member.page.goto("/logs");
  await expect(member.page).toHaveURL(/\/logs$/);

  await page.goto("/permission-groups");
  const row = page.getByRole("listitem").filter({ hasText: SHARED_GROUP_NAME });
  await expect(row).toContainText("1 user");
  await page.getByRole("button", { name: `Edit group ${SHARED_GROUP_NAME}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Read logs").uncheck();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(statusMessage(page)).toHaveText(`Group ${SHARED_GROUP_NAME} was saved.`);
  await expect(row).toContainText("Read only");

  await member.page.goto("/logs");
  await expect(member.page).toHaveURL("/");

  await page.getByRole("button", { name: `Delete group ${SHARED_GROUP_NAME}` }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "The group still has 1 user. Assign them to another group first.",
  );
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page.goto("/users");
  await page.getByRole("button", { name: `Change role and group of ${username}` }).click();
  await dialog.getByLabel("Group").selectOption({ label: E2E_GROUPS.readOnly.name });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(statusMessage(page)).toContainText("were saved");

  await page.goto("/permission-groups");
  await page.getByRole("button", { name: `Delete group ${SHARED_GROUP_NAME}` }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(statusMessage(page)).toHaveText(`Group ${SHARED_GROUP_NAME} was deleted.`);
  await expect(page.getByRole("listitem").filter({ hasText: SHARED_GROUP_NAME })).toHaveCount(0);
  await member.context.close();
});
