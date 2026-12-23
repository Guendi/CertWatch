import { expect, test } from "@playwright/test";

// The mail page only reads the URL parameter; no settings are saved.
test("A known sign-in status appears as a notice on the mail page", async ({ page }) => {
  await page.goto("/mail?oauth=denied");

  await expect(
    page.getByRole("alert").filter({ hasText: "Sign-in cancelled or access denied." }),
  ).toBeVisible();
});

test("A manipulated sign-in status such as toString shows no notice and no error", async ({
  page,
}) => {
  for (const value of ["toString", "constructor", "<script>"]) {
    const response = await page.goto(`/mail?oauth=${encodeURIComponent(value)}`);

    expect(response?.status(), value).toBe(200);
    await expect(page.getByRole("heading", { name: "Email", exact: true })).toBeVisible();
    // Next.js renders its own empty route announcer with role="alert".
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: /account connected/i })).toHaveCount(0);
  }
});
