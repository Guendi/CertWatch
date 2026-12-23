import { expect, test } from "@playwright/test";
import { E2E_ADMIN, E2E_GROUPS, E2E_USER_PREFIX } from "./support/e2e-accounts";
import { SIGNED_OUT, signIn, signedInAs } from "./support/sign-in";
import { createUserViaDialog, E2E_USER_PASSWORD } from "./support/user-dialog";
import { statusMessage } from "./support/status";

const READER = `${E2E_USER_PREFIX}reader`;
const PERMISSION_USER = `${E2E_USER_PREFIX}permissions`;
const LOCKED_USER = `${E2E_USER_PREFIX}locked`;
const KNOWN_DEVICE_USER = `${E2E_USER_PREFIX}known-device`;
const REJECTED_LOGIN = "Username or password is incorrect, or the account is temporarily locked.";

test.describe("signed out", () => {
  test.use({ storageState: SIGNED_OUT });

  test("Protected pages lead to the sign-in page", async ({ page }) => {
    await page.goto("/domains");

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("An empty sign-in shows errors at the field without a server call", async ({ page }) => {
    await page.goto("/login");
    const posts: string[] = [];
    page.on("request", (request) => request.method() === "POST" && posts.push(request.url()));

    await page.getByRole("button", { name: "Sign in" }).click();

    const identifier = page.getByLabel("Username or email");
    await expect(identifier).toBeFocused();
    await expect(identifier).toHaveAttribute("aria-invalid", "true");
    await expect(identifier).toHaveAccessibleDescription("Please enter your username or email.");
    await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription(
      "Please enter a password.",
    );
    expect(posts).toEqual([]);
  });

  test("A wrong password and an unknown account show the same message", async ({ page }) => {
    await signIn(page, E2E_ADMIN.username, "a wrong password");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);

    await signIn(page, "e2e-does-not-exist", "a wrong password");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);
    await expect(page).toHaveURL(/\/login$/);
  });

  test("Signing in by username and by email, then signing out", async ({ page }) => {
    await signIn(page, E2E_ADMIN.username, E2E_ADMIN.password());
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("complementary").getByText("e2e-admin")).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, "E2E-Admin@Example.test", E2E_ADMIN.password());
    await expect(page).toHaveURL("/");
  });

  test("The initial setup is blocked as soon as a user exists", async ({ page }) => {
    await page.goto("/setup");

    await expect(page).toHaveURL(/\/login$/);
  });
});

test("Creating a user shows field errors and prevents duplicate usernames", async ({ page }) => {
  await page.goto("/users");
  await page.getByRole("button", { name: "Create user" }).click();
  const dialog = page.getByRole("dialog");

  await dialog.getByLabel("Username").fill(READER);
  await dialog.getByLabel("Email", { exact: true }).fill(`${READER}@example.test`);
  const password = dialog.getByLabel("Password", { exact: true });
  const passwordConfirm = dialog.getByLabel("Repeat password");
  await password.fill("too short");
  await passwordConfirm.fill("too short");
  await dialog.getByRole("button", { name: "Create" }).click();

  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription(
    "The password must be at least 12 characters long.",
  );

  await password.fill(E2E_USER_PASSWORD);
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(passwordConfirm).toBeFocused();
  await expect(passwordConfirm).toHaveAccessibleDescription("The passwords do not match.");

  await passwordConfirm.fill(E2E_USER_PASSWORD);
  await dialog.getByRole("button", { name: "Create" }).click();
  const group = dialog.getByLabel("Group");
  await expect(group).toBeFocused();
  await expect(group).toHaveAccessibleDescription("Please choose a group.");

  await group.selectOption({ label: E2E_GROUPS.logReader.name });
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(statusMessage(page)).toHaveText(`User ${READER} was created.`);

  await page.getByRole("button", { name: "Create user" }).click();
  await dialog.getByLabel("Username").fill(READER);
  await dialog.getByLabel("Email", { exact: true }).fill(`${READER}-second@example.test`);
  await dialog.getByLabel("Password", { exact: true }).fill(E2E_USER_PASSWORD);
  await dialog.getByLabel("Repeat password").fill(E2E_USER_PASSWORD);
  await dialog.getByLabel("Group").selectOption({ label: E2E_GROUPS.readOnly.name });
  await dialog.getByRole("button", { name: "Create" }).click();

  const username = dialog.getByLabel("Username");
  await expect(username).toBeFocused();
  await expect(username).toHaveAccessibleDescription("This username is already taken.");
});

test("After three failed attempts the account is locked until an administrator unlocks it", async ({
  page,
  browser,
  baseURL,
}) => {
  await createUserViaDialog(page, { username: LOCKED_USER });

  const visitor = await browser.newContext({ baseURL, storageState: SIGNED_OUT });
  const visitorPage = await visitor.newPage();
  for (let attempt = 0; attempt < 3; attempt++) {
    await signIn(visitorPage, LOCKED_USER, "a wrong password");
    await expect(visitorPage.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);
  }
  await signIn(visitorPage, LOCKED_USER, E2E_USER_PASSWORD);
  await expect(visitorPage.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);
  await expect(visitorPage).toHaveURL(/\/login$/);

  await page.goto("/logs");
  const lockRow = page.getByRole("row").filter({ hasText: "auth.locked" }).first();
  await expect(lockRow).toContainText(LOCKED_USER);
  await expect(lockRow).toContainText(
    `The account ${LOCKED_USER} was locked for 15 minutes after 3 failed attempts`,
  );

  await page.goto("/users");
  await expect(page.getByText("Locked until")).toBeVisible();
  await page.getByRole("button", { name: `Unlock ${LOCKED_USER}` }).click();
  await expect(statusMessage(page)).toHaveText(`${LOCKED_USER} has been unlocked.`);
  await expect(page.getByText("Locked until")).toHaveCount(0);

  await signIn(visitorPage, LOCKED_USER, E2E_USER_PASSWORD);
  await expect(visitorPage).toHaveURL("/");
  await visitor.close();
});

test("Failed attempts by others do not lock the owner out on their trusted device", async ({
  page,
  browser,
  baseURL,
}) => {
  await createUserViaDialog(page, { username: KNOWN_DEVICE_USER });
  const owner = await signedInAs(browser, baseURL, KNOWN_DEVICE_USER);
  await owner.page.getByRole("button", { name: "Sign out" }).click();
  await expect(owner.page).toHaveURL(/\/login$/);

  const stranger = await browser.newContext({ baseURL, storageState: SIGNED_OUT });
  const strangerPage = await stranger.newPage();
  for (let attempt = 0; attempt < 3; attempt++) {
    await signIn(strangerPage, KNOWN_DEVICE_USER, "a wrong password");
    await expect(strangerPage.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);
  }
  await signIn(strangerPage, KNOWN_DEVICE_USER, E2E_USER_PASSWORD);
  await expect(strangerPage.getByRole("main").getByRole("alert")).toHaveText(REJECTED_LOGIN);

  await signIn(owner.page, KNOWN_DEVICE_USER, E2E_USER_PASSWORD);

  await expect(owner.page).toHaveURL("/");
  await owner.context.close();
  await stranger.close();
});

test("The group's permissions apply to the menu, pages and API routes, and immediately after a group change", async ({
  page,
  browser,
  baseURL,
}) => {
  await createUserViaDialog(page, {
    username: PERMISSION_USER,
    group: E2E_GROUPS.logReader.name,
  });

  const reader = await signedInAs(browser, baseURL, PERMISSION_USER);
  const menu = reader.page.getByRole("navigation", { name: "Workspace" });
  await expect(menu.getByRole("link", { name: "Logs" })).toBeVisible();
  for (const hidden of ["Email", "Settings", "Users", "Permission groups"])
    await expect(menu.getByRole("link", { name: hidden })).toHaveCount(0);
  await reader.page.goto("/mail");
  await expect(reader.page).toHaveURL("/");
  await reader.page.goto("/users");
  await expect(reader.page).toHaveURL("/");
  expect((await reader.context.request.get("/api/backup")).status()).toBe(403);
  expect((await reader.context.request.get("/api/logs")).status()).toBe(200);

  await page.getByRole("button", { name: `Change role and group of ${PERMISSION_USER}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Group").selectOption({ label: E2E_GROUPS.checker.name });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(statusMessage(page)).toHaveText(`Role and group of ${PERMISSION_USER} were saved.`);

  await reader.page.goto("/logs");
  await expect(reader.page).toHaveURL("/");
  expect((await reader.context.request.get("/api/logs")).status()).toBe(403);
  // Last on purpose: the dev server compiles the route on first access and reloads open pages.
  await reader.page.goto("/permission-groups");
  await expect(reader.page).toHaveURL("/");
  await reader.context.close();
});
