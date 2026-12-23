import { expect, test } from "@playwright/test";
import { MAX_CLIENT_ATTEMPTS } from "../src/lib/attempt-limit";
import { SIGNED_OUT, signIn } from "./support/sign-in";

test("Pages send security headers and do not reveal the framework", async ({ page }) => {
  const headers = (await page.request.get("/login")).headers();

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("same-origin");
  expect(headers).not.toHaveProperty("x-powered-by");
});

test.describe("signed out", () => {
  // A documentation address of its own for every run, so that the lock does not affect other tests.
  const client = `2001:db8:${Date.now().toString(16).slice(-4)}:1::1`;
  test.use({ storageState: SIGNED_OUT, extraHTTPHeaders: { "x-forwarded-for": client } });

  test("After too many failed attempts from one client every further sign-in is rejected", async ({
    page,
  }) => {
    test.slow();
    const error = page.getByRole("main").getByRole("alert");
    await signIn(page, "e2e-does-not-exist", "a wrong password");
    const submit = page.getByRole("button", { name: "Sign in" });
    for (let attempt = 1; attempt < MAX_CLIENT_ATTEMPTS; attempt++) {
      await expect(error).toContainText("Username or password is incorrect");
      await submit.click();
      await expect(error).toHaveCount(0);
    }
    await expect(error).toContainText("Username or password is incorrect");

    await submit.click();

    await expect(error).toHaveText("Too many attempts. Please try again in 5 minutes.");
  });
});
