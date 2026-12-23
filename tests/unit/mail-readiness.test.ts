import assert from "node:assert/strict";
import { test } from "node:test";
import { isMailConfigured } from "../../src/lib/mail-readiness";
import type { MonitorSettings } from "../../src/types/settings";

/** Creates complete SMTP settings ready to send; overrides change individual fields. */
function monitorSettings(overrides: Partial<MonitorSettings> = {}): MonitorSettings {
  return {
    scheduleFrequency: "daily",
    scheduleWeekday: 0,
    scheduleTime: "00:00",
    scheduleTimezone: "Europe/Zurich",
    mailProvider: "smtp",
    googleClientId: "",
    hasGoogleSecret: false,
    googleAccount: "",
    googleConnected: false,
    microsoftTenantId: "",
    microsoftClientId: "",
    hasMicrosoftSecret: false,
    microsoftAccount: "",
    microsoftConnected: false,
    microsoftSecretExpiresAt: null,
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: "",
    mailFrom: "from@example.com",
    mailTo: "to@example.com",
    warningDays: 30,
    mailLocale: "de",
    nextRunAt: null,
    schedulerEnabled: false,
    hasPassword: false,
    lastRunAt: null,
    lastError: null,
    schedulerHeartbeatAt: null,
    workerOnline: false,
    ...overrides,
  };
}

test("Without a recipient no delivery method is ready to send", () => {
  assert.equal(isMailConfigured(monitorSettings({ mailTo: "" })), false);
  assert.equal(
    isMailConfigured(
      monitorSettings({ mailTo: "", mailProvider: "google", googleConnected: true }),
    ),
    false,
  );
});

test("SMTP is ready to send with server, sender and recipient", () => {
  assert.equal(isMailConfigured(monitorSettings()), true);
});

test("SMTP without a server is not ready to send", () => {
  assert.equal(isMailConfigured(monitorSettings({ smtpHost: "" })), false);
});

test("SMTP without a sender is not ready to send", () => {
  assert.equal(isMailConfigured(monitorSettings({ mailFrom: "" })), false);
});

test("Google is only ready to send with a connected account", () => {
  const google = { mailProvider: "google" as const, smtpHost: "", mailFrom: "" };

  assert.equal(isMailConfigured(monitorSettings({ ...google, googleConnected: true })), true);
  assert.equal(isMailConfigured(monitorSettings({ ...google, googleConnected: false })), false);
});

test("Microsoft is only ready to send with a connected account", () => {
  const microsoft = { mailProvider: "microsoft-user" as const, smtpHost: "", mailFrom: "" };

  assert.equal(isMailConfigured(monitorSettings({ ...microsoft, microsoftConnected: true })), true);
  assert.equal(
    isMailConfigured(monitorSettings({ ...microsoft, microsoftConnected: false })),
    false,
  );
});

test("A connected account of another provider does not count", () => {
  const settings = monitorSettings({ mailProvider: "microsoft-user", googleConnected: true });

  assert.equal(isMailConfigured(settings), false);
});
