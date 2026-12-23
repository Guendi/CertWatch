import { test, expect } from "@playwright/test";
import { db } from "../src/lib/db";

// Only creates, edits and removes exceptions, never runs a TLS check of an internal service.
test("internal targets can be validated, saved, edited and revoked without a restart", async ({
  page,
}) => {
  const hostname = `gui-internal-${Date.now()}.example.com`;
  try {
    await page.goto("/settings?tab=internal");
    await expect(page.getByRole("tab", { name: "Internal targets", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.getByRole("button", { name: "Allow target", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Domain name", { exact: true }).fill(hostname);
    await dialog.getByLabel("Port (optional, default 443)", { exact: true }).fill("65536");
    await dialog.getByLabel("Internal IP addresses", { exact: true }).fill("127.0.0.1");
    await dialog.getByRole("button", { name: "Save exception", exact: true }).click();
    await expect(dialog).toContainText("integer port from 1 to 65535");
    await dialog.getByLabel("Port (optional, default 443)", { exact: true }).fill("4432");
    await dialog.getByRole("button", { name: "Save exception", exact: true }).click();
    await expect(dialog).toContainText("Loopback, link-local");
    await dialog.getByLabel("Internal IP addresses", { exact: true }).fill("10.20.30.40, fd00::1");
    await dialog.getByRole("button", { name: "Save exception", exact: true }).click();
    await expect(dialog).toBeHidden();
    const panel = page.getByRole("tabpanel", { name: "Internal targets", exact: true });
    await expect(panel).toContainText(`${hostname}:4432`);

    // A full page load proves persistence; an empty port field sets 443.
    await page.reload();
    await panel
      .getByRole("button", { name: `Edit exception for ${hostname}:4432`, exact: true })
      .click();
    await dialog.getByLabel("Port (optional, default 443)", { exact: true }).fill("");
    await dialog.getByRole("button", { name: "Save exception", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(panel).toContainText(`${hostname}:443`);
    expect(
      (
        await db.certificateInternalTarget.findUniqueOrThrow({
          where: { hostname_port: { hostname, port: 443 } },
        })
      ).port,
    ).toBe(443);

    await panel
      .getByRole("button", { name: `Remove exception for ${hostname}:443`, exact: true })
      .click();
    await dialog.getByRole("button", { name: "Remove exception", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(panel).not.toContainText(hostname);
    expect(await db.certificateInternalTarget.count({ where: { hostname } })).toBe(0);
  } finally {
    await db.certificateInternalTarget.deleteMany({ where: { hostname } });
    await db.auditLog.deleteMany({ where: { hostname } });
  }
});
