import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator } from "../../src/lib/i18n/translate";
import { describeNextRun, formatScheduleTime } from "../../src/lib/scheduler-display";
import type { MonitorSettings } from "../../src/types/settings";

// Fixed time in winter: Zurich is exactly one hour ahead of UTC then.
const INSTANT = "2026-01-15T08:30:00.000Z";
const DE = createTranslator("de");
const EN = createTranslator("en");

/** Creates settings with an enabled, already planned scheduler in Zurich. */
function monitorSettings(overrides: Partial<MonitorSettings> = {}): MonitorSettings {
  return {
    scheduleFrequency: "daily",
    scheduleWeekday: 0,
    scheduleTime: "09:30",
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
    smtpHost: "",
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: "",
    mailFrom: "",
    mailTo: "",
    warningDays: 30,
    mailLocale: "de",
    nextRunAt: INSTANT,
    schedulerEnabled: true,
    hasPassword: false,
    lastRunAt: null,
    lastError: null,
    schedulerHeartbeatAt: null,
    workerOnline: true,
    ...overrides,
  };
}

test('Without a timestamp the placeholder "None yet" appears', () => {
  assert.equal(formatScheduleTime(null, "Europe/Zurich", DE), "Noch keiner");
  assert.equal(formatScheduleTime(null, "Europe/Zurich", EN), "None yet");
});

test("The timestamp is shown in the time zone of the schedule", () => {
  const utc = formatScheduleTime(INSTANT, "UTC", DE);
  const zurich = formatScheduleTime(INSTANT, "Europe/Zurich", DE);

  assert.match(utc, /08:30/);
  assert.match(zurich, /09:30/);
});

test("The date changes with the time zone if the time is close to midnight", () => {
  // 23:30 UTC is already 00:30 on the next day in Zurich.
  const lateEvening = "2026-01-15T23:30:00.000Z";

  assert.match(formatScheduleTime(lateEvening, "UTC", DE, "short"), /15\.01\.26/);
  assert.match(formatScheduleTime(lateEvening, "Europe/Zurich", DE, "short"), /16\.01\.26/);
});

test("The English interface shows the date in British format", () => {
  assert.equal(formatScheduleTime(INSTANT, "Europe/Zurich", EN, "short"), "15/01/2026, 09:30");
});

test('A disabled scheduler shows "Disabled" even if a run is stored', () => {
  assert.equal(describeNextRun(monitorSettings({ schedulerEnabled: false }), DE), "Deaktiviert");
  assert.equal(describeNextRun(monitorSettings({ schedulerEnabled: false }), EN), "Disabled");
});

test("An enabled scheduler without a run shows that the scheduler is still planning", () => {
  assert.equal(
    describeNextRun(monitorSettings({ nextRunAt: null }), DE),
    "Wird vom Scheduler geplant",
  );
});

test("The planned run is formatted in the time zone of the schedule", () => {
  const settings = monitorSettings();

  const description = describeNextRun(settings, DE, "short");

  assert.equal(description, formatScheduleTime(INSTANT, "Europe/Zurich", DE, "short"));
  assert.match(description, /09:30/);
});
