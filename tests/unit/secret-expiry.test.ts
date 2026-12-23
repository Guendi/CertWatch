import { test } from "node:test";
import assert from "node:assert/strict";
import { createTranslator } from "../../src/lib/i18n/translate";
import { secretWarningDue, secretWarningMessage } from "../../src/lib/secret-expiry";

const NOW = Date.parse("2026-10-02T06:00:00Z");
const DAY = 86400000;
const base = {
  mailProvider: "microsoft-user",
  mailTo: "admin@example.com",
  microsoftSecretExpiresAt: new Date(NOW + 20 * DAY),
  microsoftSecretWarnedAt: null as Date | null,
};

test("Warning mail from 30 days before expiry, then at most every 7 days", () => {
  assert.equal(secretWarningDue(base, NOW), true);
  assert.equal(
    secretWarningDue({ ...base, microsoftSecretExpiresAt: new Date(NOW + 31 * DAY) }, NOW),
    false,
  );
  assert.equal(
    secretWarningDue({ ...base, microsoftSecretWarnedAt: new Date(NOW - 6 * DAY) }, NOW),
    false,
  );
  assert.equal(
    secretWarningDue({ ...base, microsoftSecretWarnedAt: new Date(NOW - 7 * DAY) }, NOW),
    true,
  );
});

test("No warning mail without Microsoft delivery, recipient or expiry date", () => {
  assert.equal(secretWarningDue({ ...base, mailProvider: "smtp" }, NOW), false);
  assert.equal(secretWarningDue({ ...base, mailTo: "" }, NOW), false);
  assert.equal(secretWarningDue({ ...base, microsoftSecretExpiresAt: null }, NOW), false);
});

test("The warning text names remaining validity, date and steps, but no secret", () => {
  const settings = {
    microsoftClientId: "app-id",
    microsoftSecretExpiresAt: base.microsoftSecretExpiresAt,
  };
  const { subject, text } = secretWarningMessage(settings, NOW);
  assert.match(subject, /expires in 20 days \(22\/10\/2026\)/);
  assert.match(text, /Client ID: app-id/);
  assert.match(text, /Create a new client secret/);
  const expired = secretWarningMessage(
    { ...settings, microsoftSecretExpiresAt: new Date(NOW - 2 * DAY) },
    NOW,
  );
  assert.match(expired.subject, /expired on 30\/09\/2026/);
});

test("The warning mail about the secret can be sent in German", () => {
  const settings = {
    microsoftClientId: "app-id",
    microsoftSecretExpiresAt: base.microsoftSecretExpiresAt,
  };

  const { subject, text } = secretWarningMessage(settings, NOW, createTranslator("de"));

  assert.equal(subject, "CertWatch: Microsoft-Client-Secret läuft in 20 Tagen ab (22.10.2026)");
  assert.match(text, /^Das Client-Secret der Microsoft-Entra-ID-App/);
  assert.match(text, /Client-ID: app-id/);
  assert.match(text, /Diese Erinnerung wiederholt sich alle 7 Tage/);
});
