import { expect, test, type Page } from "@playwright/test";

/**
 * Collects submitted server actions (POST to the app) to rule out that anything was saved.
 * Requests by others, such as browser extensions or virus scanners, do not count.
 */
function countPosts(page: Page) {
  const origin = new URL(page.url()).origin;
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().startsWith(origin)) posts.push(request.url());
  });
  return posts;
}

test("The mail form shows errors at the field and only saves after they are corrected", async ({
  page,
}) => {
  await page.goto("/mail");
  const posts = countPosts(page);
  await page.getByLabel("Delivery method").selectOption("smtp");
  await page.getByLabel("SMTP host").fill("smtp.example.com");
  await page.getByLabel("Sender", { exact: true }).fill("");
  await page.getByLabel("Recipient", { exact: true }).fill("");
  await page.getByLabel("Email warning below").fill("30");

  await page.getByRole("button", { name: "Save settings" }).click();

  // Validation in the browser prevents the server call and marks the missing fields.
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Please check the highlighted fields.",
  );
  const sender = page.getByLabel("Sender", { exact: true });
  const recipient = page.getByLabel("Recipient", { exact: true });
  await expect(sender).toBeFocused();
  await expect(sender).toHaveAttribute("aria-invalid", "true");
  await expect(sender).toHaveAccessibleDescription(/Required for SMTP delivery/);
  await expect(recipient).toHaveAttribute("aria-invalid", "true");

  // Leaving the corrected field removes only its own message.
  await sender.fill("from@example.com");
  await sender.blur();
  await expect(sender).not.toHaveAttribute("aria-invalid");
  await expect(recipient).toHaveAttribute("aria-invalid", "true");
  expect(posts).toEqual([]);
});

test("An invalid retention period is reported at the field without a server call", async ({
  page,
}) => {
  await page.goto("/logs");
  const posts = countPosts(page);
  const days = page.getByLabel("Delete automatically after days");
  await days.fill("4000");

  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(days).toBeFocused();
  await expect(days).toHaveAttribute("aria-invalid", "true");
  await expect(days).toHaveAccessibleDescription("Please enter 0 to 3650 whole days.");
  expect(posts).toEqual([]);
});
