import { expect, type Browser, type Page } from "@playwright/test";
import { E2E_USER_PASSWORD } from "./user-dialog";

/** Browser state without a sign-in, so that a test does not start as administrator. */
export const SIGNED_OUT = { cookies: [], origins: [] };

/** Signs in through the form; tests without a sign-in start on the sign-in page. */
export async function signIn(page: Page, identifier: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Username or email").fill(identifier);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Signs a user in within a fresh browser context, without the administrator's sign-in. */
export async function signedInAs(
  browser: Browser,
  baseURL: string | undefined,
  identifier: string,
  password = E2E_USER_PASSWORD,
) {
  const context = await browser.newContext({ baseURL, storageState: SIGNED_OUT });
  const page = await context.newPage();
  await signIn(page, identifier, password);
  await expect(page).toHaveURL("/");
  return { context, page };
}
