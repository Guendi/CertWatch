import "dotenv/config";
import { test, expect } from "@playwright/test";
import { db } from "../src/lib/db";
import { readMailSecret } from "../src/lib/mail-secrets";
import { isEncryptedSecret } from "../src/lib/secret-crypto";
import { E2E_GROUPS, E2E_USER_PREFIX } from "./support/e2e-accounts";
import { signedInAs } from "./support/sign-in";
import { statusMessage } from "./support/status";
import { createUserViaDialog } from "./support/user-dialog";

test("Settings are saved, the password stays hidden and page views do not check certificates", async ({
  page,
}) => {
  const previous = await db.settings.findUnique({ where: { id: 1 } });
  const domain = await db.domain.create({ data: { hostname: `no-check-${Date.now()}.invalid` } });
  try {
    await db.settings.deleteMany();
    await page.goto("/");
    await expect(page.getByLabel("SMTP host")).toHaveCount(0);
    await page
      .getByRole("navigation", { name: "Workspace", exact: true })
      .getByRole("link", { name: "Scheduler", exact: true })
      .click();
    await expect(page).toHaveURL(/\/scheduler$/);
    await page.getByLabel("Repeat").selectOption("weekly");
    await page.getByLabel("Weekday").selectOption("0");
    await page.getByLabel("Time", { exact: true }).fill("00:00");
    await page.getByLabel("Enable background checks").check();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.", { exact: true })).toBeVisible();
    const scheduled = await db.settings.findUniqueOrThrow({ where: { id: 1 } });
    await expect(page.getByText("Scheduler not reachable", { exact: true })).toBeVisible();
    // The status query must not reset unsaved form input.
    await page.getByLabel("Time", { exact: true }).fill("09:17");
    await db.settings.update({ where: { id: 1 }, data: { schedulerHeartbeatAt: new Date() } });
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(page.getByText("Scheduler reachable", { exact: true })).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByLabel("Time", { exact: true })).toHaveValue("09:17");
    await page
      .getByRole("navigation", { name: "Workspace", exact: true })
      .getByRole("link", { name: "Email", exact: true })
      .click();
    await expect(page).toHaveURL(/\/mail$/);
    await expect(page.getByLabel("Repeat")).toHaveCount(0);
    await page.getByLabel("Email warning below").fill("14");
    await page.getByLabel("SMTP password", { exact: true }).fill("test-secret-never-render");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Email warning below")).toHaveValue("14");
    await expect(page.getByLabel("SMTP password (empty = unchanged)")).toHaveValue("");
    expect(await page.content()).not.toContain("test-secret-never-render");
    expect((await db.domain.findUniqueOrThrow({ where: { id: domain.id } })).checkedAt).toBeNull();
    let releaseSend!: () => void;
    const sendGate = new Promise<void>((resolve) => {
      releaseSend = resolve;
    });
    await page.route("**/mail", async (route) => {
      if (route.request().method() === "POST") await sendGate;
      await route.continue();
    });
    try {
      await page.getByRole("button", { name: "Send email report" }).click();
      await expect(page.getByRole("button", { name: "Sending report …" })).toBeDisabled();
      await expect(statusMessage(page)).toContainText("Sending email report");
    } finally {
      releaseSend();
    }
    await expect(
      page.getByText("Please configure SMTP, sender and recipient first.", { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Please configure SMTP");
    await page.unroute("**/mail");
    const afterMail = await db.settings.findUniqueOrThrow({ where: { id: 1 } });
    expect(afterMail.scheduleFrequency).toBe("weekly");
    expect(afterMail.scheduleWeekday).toBe(0);
    expect(afterMail.scheduleTime).toBe("00:00");
    expect(afterMail.schedulerEnabled).toBe(true);
    expect(afterMail.nextRunAt).toEqual(scheduled.nextRunAt);
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Scheduler" })
      .click();
    await expect(page.getByLabel("Repeat")).toHaveValue("weekly");
    await expect(page.getByLabel("Weekday")).toHaveValue("0");
    await expect(page.getByLabel("Time", { exact: true })).toHaveValue("00:00");
    await page.getByLabel("Repeat").selectOption("daily");
    await page.getByLabel("Time", { exact: true }).fill("08:30");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.", { exact: true })).toBeVisible();
    const afterScheduler = await db.settings.findUniqueOrThrow({ where: { id: 1 } });
    expect(afterScheduler.scheduleFrequency).toBe("daily");
    expect(afterScheduler.scheduleTime).toBe("08:30");
    expect(afterScheduler.warningDays).toBe(14);
    expect(isEncryptedSecret(afterScheduler.smtpPassword)).toBe(true);
    expect(readMailSecret("smtpPassword", afterScheduler)).toBe("test-secret-never-render");
  } finally {
    await db.domain.deleteMany({ where: { id: domain.id } });
    await db.settings.deleteMany();
    if (previous) await db.settings.create({ data: previous });
  }
});

test("A new SMTP host requires the stored password again", async ({ page }) => {
  const previous = await db.settings.findUnique({ where: { id: 1 } });
  try {
    await db.settings.deleteMany();
    await page.goto("/mail");
    await page.getByLabel("SMTP host").fill("smtp.example.invalid");
    await page.getByLabel("SMTP password", { exact: true }).fill("test-secret");
    await page.getByLabel("Sender").fill("from@example.com");
    await page.getByLabel("Recipient").fill("to@example.com");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(statusMessage(page)).toHaveText("Settings saved.");
    // Only after reloading is the entered password no longer in the form.
    await page.reload();

    await page.getByLabel("SMTP host").fill("other.example.invalid");
    await page.getByRole("button", { name: "Save settings" }).click();

    await expect(page.getByText("Please enter the password again")).toBeVisible();
    await expect(page.getByLabel("SMTP password (empty = unchanged)")).toBeFocused();
    const stored = await db.settings.findUniqueOrThrow({ where: { id: 1 } });
    expect(stored.smtpHost).toBe("smtp.example.invalid");
  } finally {
    await db.settings.deleteMany();
    if (previous) await db.settings.create({ data: previous });
  }
});

test("Without the administrator role only recipient, warning threshold and language can be changed", async ({
  page,
  browser,
  baseURL,
}) => {
  const previous = await db.settings.findUnique({ where: { id: 1 } });
  const username = `${E2E_USER_PREFIX}mail-user`;
  const server = { smtpHost: "smtp.example.invalid", mailFrom: "from@example.com" };
  try {
    await db.settings.deleteMany();
    await db.settings.create({ data: { id: 1, ...server, mailTo: "old@example.com" } });
    await createUserViaDialog(page, { username, group: E2E_GROUPS.mailer.name });
    const mailer = await signedInAs(browser, baseURL, username);
    await mailer.page.goto("/mail");

    await expect(mailer.page.getByText("managed by administrators")).toBeVisible();
    for (const hidden of ["Delivery method", "SMTP host", "Sender"])
      await expect(mailer.page.getByLabel(hidden)).toHaveCount(0);
    const recipient = mailer.page.getByLabel("Recipient");
    await recipient.fill("");
    await mailer.page.getByRole("button", { name: "Save settings" }).click();
    await expect(recipient).toHaveAccessibleDescription("Please enter a valid recipient address.");
    await recipient.fill("new@example.com");
    await recipient.blur();
    await expect(recipient).not.toHaveAttribute("aria-invalid");
    // A manipulated form sends the locked fields anyway.
    await recipient.evaluate((input: HTMLInputElement) => {
      const forged = {
        mailProvider: "smtp",
        smtpHost: "evil.invalid",
        mailFrom: "evil@example.com",
      };
      for (const [name, value] of Object.entries(forged))
        input.form!.append(Object.assign(document.createElement("input"), { name, value }));
    });
    await mailer.page.getByRole("button", { name: "Save settings" }).click();

    await expect(statusMessage(mailer.page)).toHaveText("Settings saved.");
    expect(await db.settings.findUniqueOrThrow({ where: { id: 1 } })).toMatchObject({
      ...server,
      mailTo: "new@example.com",
    });
    const connect = await mailer.context.request.get("/api/mail-oauth/start?provider=google");
    expect(connect.status()).toBe(403);
    await mailer.context.close();
  } finally {
    await db.settings.deleteMany();
    if (previous) await db.settings.create({ data: previous });
  }
});

test.afterAll(async () => {
  await db.$disconnect();
});
