import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator } from "../../src/lib/i18n/translate";
import { describeSecretExpiry } from "../../src/lib/secret-expiry-display";

// Fixed time: depending on the test the secret expires before or after this day.
const NOW = Date.parse("2026-09-28T12:00:00Z");
const DE = createTranslator("de");
const EN = createTranslator("en");

test("A distant expiry date is shown calmly with date and remaining days", () => {
  const view = describeSecretExpiry("2027-01-01", DE, NOW);

  assert.equal(view.urgent, false);
  assert.equal(view.message, "Das Client-Secret läuft am 01.01.2027 ab (in 95 Tagen).");
});

test("The notice is highlighted within the 30-day period", () => {
  const view = describeSecretExpiry("2026-10-28", DE, NOW);

  assert.equal(view.urgent, true);
  assert.match(view.message, /in 30 Tagen/);
});

test("Exactly one remaining day uses the singular", () => {
  assert.match(describeSecretExpiry("2026-09-29", DE, NOW).message, /\(in 1 Tag\)/);
  assert.match(describeSecretExpiry("2026-09-29", EN, NOW).message, /\(in 1 day\)/);
});

test("An expired secret names the date and the consequence for email delivery", () => {
  const view = describeSecretExpiry("2026-09-01", DE, NOW);

  assert.equal(view.urgent, true);
  assert.equal(
    view.message,
    "Das Client-Secret ist seit 01.09.2026 abgelaufen. Der Mailversand funktioniert erst nach dem Erneuern wieder.",
  );
});

test("The English interface shows the date in British format and the remaining days", () => {
  const view = describeSecretExpiry("2027-01-01", EN, NOW);

  assert.equal(view.message, "The client secret expires on 01/01/2027 (in 95 days).");
});
