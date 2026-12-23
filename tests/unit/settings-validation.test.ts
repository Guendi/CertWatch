import { test } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../../src/lib/i18n/app-error";
import {
  parseMailNotificationSettings,
  parseMailSettings,
  parseScheduleSettings,
  type StoredMailSettings,
} from "../../src/lib/settings-validation";

/** Creates a real FormData object for the server-side form validation. */
function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

/** Stored state without credentials; tests override only what they need. */
function stored(values: Partial<StoredMailSettings> = {}): StoredMailSettings {
  return {
    smtpHost: "",
    smtpUser: "",
    smtpPassword: "",
    googleClientId: "",
    googleClientSecret: "",
    microsoftTenantId: "",
    microsoftClientId: "",
    microsoftClientSecret: "",
    microsoftSecretExpiresAt: null,
    ...values,
  };
}

/** Returns key and field of the validation error so that tests do not depend on the wording. */
function failure(check: () => unknown) {
  try {
    check();
  } catch (error) {
    assert.ok(error instanceof AppError, String(error));
    return { key: error.key, field: error.field };
  }
  assert.fail("Validation should have failed.");
}

const MICROSOFT = {
  mailProvider: "microsoft-user",
  warningDays: "30",
  microsoftTenantId: "consumers",
  microsoftClientId: "app",
  microsoftClientSecret: "secret",
};

test("The mail form keeps empty passwords and rejects incompatible TLS at the field", () => {
  const data = form({ smtpPort: "587", warningDays: "30", smtpPassword: "", intervalMinutes: "1" });
  assert.equal("smtpPassword" in parseMailSettings(data, null), false);
  assert.equal("intervalMinutes" in parseMailSettings(data, null), false);
  data.set("clearPassword", "on");
  assert.equal(parseMailSettings(data, null).smtpPassword, "");
  data.set("smtpSecure", "on");
  assert.deepEqual(
    failure(() => parseMailSettings(data, null)),
    {
      key: "settings.port587Tls",
      field: "smtpSecure",
    },
  );
});

test("Partially filled SMTP delivery reports the missing field", () => {
  const data = form({ warningDays: "30", smtpHost: "smtp.example.com", mailTo: "to@example.com" });
  assert.deepEqual(
    failure(() => parseMailSettings(data, null)),
    {
      key: "settings.smtpFieldRequired",
      field: "mailFrom",
    },
  );
});

test("Empty or fractional numbers result in the message of the field instead of 0", () => {
  assert.deepEqual(
    failure(() => parseMailSettings(form({ warningDays: "" }), null)),
    {
      key: "settings.invalidWarningDays",
      field: "warningDays",
    },
  );
  assert.deepEqual(
    failure(() => parseMailSettings(form({ warningDays: "30", smtpPort: "1.5" }), null)),
    { key: "settings.invalidSmtpPort", field: "smtpPort" },
  );
});

test("Google requires client ID and secret; a stored secret is enough", () => {
  const data = form({
    mailProvider: "google",
    warningDays: "30",
    googleClientId: "123-abc.apps.googleusercontent.com",
    mailTo: "to@example.com",
  });
  assert.deepEqual(
    failure(() => parseMailSettings(data, null)),
    {
      key: "settings.credentialRequired",
      field: "googleClientSecret",
    },
  );
  const saved = stored({
    googleClientId: "123-abc.apps.googleusercontent.com",
    googleClientSecret: "enc:v1:stored",
  });
  const parsed = parseMailSettings(data, saved);
  assert.equal(parsed.mailProvider, "google");
  assert.equal("googleClientSecret" in parsed, false);
  assert.equal("googleRefreshToken" in parsed, false);
  data.set("googleClientId", "evil client");
  assert.deepEqual(
    failure(() => parseMailSettings(data, saved)),
    {
      key: "settings.invalidClientId",
      field: "googleClientId",
    },
  );
});

test("Unknown delivery methods are rejected", () => {
  for (const mailProvider of ["unknown", "microsoft-app"])
    assert.equal(
      failure(() => parseMailSettings(form({ mailProvider, warningDays: "30" }), null)).key,
      "settings.unknownProvider",
    );
});

test("Fields of hidden delivery methods are neither checked nor saved", () => {
  const saved = stored({ googleClientId: "old", googleClientSecret: "enc:v1:g" });
  const parsed = parseMailSettings(
    form({ ...MICROSOFT, googleClientId: "evil client", smtpPort: "x", smtpHost: "a b" }),
    saved,
  );
  assert.equal("googleClientId" in parsed, false);
  assert.equal("smtpHost" in parsed, false);
  // The Google connection remains although the hidden field differs.
  assert.equal("googleRefreshToken" in parsed, false);
});

test("A changed client or tenant ID of the selected delivery method discards the connected account", () => {
  const saved = stored({
    microsoftTenantId: "contoso.onmicrosoft.com",
    microsoftClientId: "app",
    microsoftClientSecret: "enc:v1:m",
  });
  const result = parseMailSettings(form(MICROSOFT), saved);
  assert.equal(result.microsoftRefreshToken, "");
  assert.equal(result.microsoftAccount, "");
});

test("Microsoft stores the secret untrimmed and checks the expiry date", () => {
  const values = {
    ...MICROSOFT,
    microsoftClientSecret: " secret with spaces ",
    microsoftSecretExpiresAt: "2027-03-31",
  };
  const parsed = parseMailSettings(form(values), null);
  assert.equal(parsed.microsoftClientSecret, " secret with spaces ");
  assert.equal(parsed.microsoftSecretExpiresAt?.toISOString(), "2027-03-31T00:00:00.000Z");
  assert.equal(
    parseMailSettings(form({ ...values, microsoftSecretExpiresAt: "" }), null)
      .microsoftSecretExpiresAt,
    null,
  );
  assert.deepEqual(
    failure(() =>
      parseMailSettings(form({ ...values, microsoftSecretExpiresAt: "2027-02-30" }), null),
    ),
    { key: "settings.invalidExpiry", field: "microsoftSecretExpiresAt" },
  );
});

test("A new expiry date resets the warning mail about the secret", () => {
  const saved = stored({
    microsoftTenantId: "consumers",
    microsoftClientId: "app",
    microsoftClientSecret: "enc:v1:m",
    microsoftSecretExpiresAt: new Date("2026-10-20T00:00:00Z"),
  });
  const unchanged = parseMailSettings(
    form({ ...MICROSOFT, microsoftSecretExpiresAt: "2026-10-20" }),
    saved,
  );
  assert.equal("microsoftSecretWarnedAt" in unchanged, false);
  const renewed = parseMailSettings(
    form({ ...MICROSOFT, microsoftSecretExpiresAt: "2028-10-20" }),
    saved,
  );
  assert.equal(renewed.microsoftSecretWarnedAt, null);
});

test("The schedule form ignores mail fields and disables the run explicitly", () => {
  const data = form({
    scheduleFrequency: "weekly",
    scheduleWeekday: "0",
    scheduleTime: "00:00",
    scheduleTimezone: "Europe/Zurich",
    smtpHost: "unwanted.example",
  });
  const parsed = parseScheduleSettings(data);
  assert.equal(parsed.schedulerEnabled, false);
  assert.equal(parsed.nextRunAt, null);
  assert.equal("smtpHost" in parsed, false);
  data.set("scheduleTime", "24:60");
  assert.deepEqual(
    failure(() => parseScheduleSettings(data)),
    {
      key: "schedule.invalidTime",
      field: "scheduleTime",
    },
  );
});

test("An unknown time zone is assigned to the time zone field", () => {
  const data = form({
    scheduleFrequency: "daily",
    scheduleWeekday: "1",
    scheduleTime: "08:00",
    scheduleTimezone: "Mars/Olympus",
  });
  assert.deepEqual(
    failure(() => parseScheduleSettings(data)),
    {
      key: "schedule.invalidTimezone",
      field: "scheduleTimezone",
    },
  );
});

test("The email language is English by default and can only be chosen from the list", () => {
  assert.equal(parseMailSettings(form({ warningDays: "30" }), null).mailLocale, "en");
  assert.equal(
    parseMailSettings(form({ warningDays: "30", mailLocale: "de" }), null).mailLocale,
    "de",
  );
  assert.equal(
    failure(() => parseMailSettings(form({ warningDays: "30", mailLocale: "fr" }), null)).key,
    "settings.unknownMailLocale",
  );
});

test("A new SMTP server or user requires the password again", () => {
  const saved = stored({
    smtpHost: "smtp.example.com",
    smtpUser: "mailer",
    smtpPassword: "enc:v2:p",
  });
  const values = {
    warningDays: "30",
    smtpHost: "smtp.example.com",
    smtpUser: "mailer",
    mailFrom: "from@example.com",
    mailTo: "to@example.com",
  };
  assert.equal("smtpPassword" in parseMailSettings(form(values), saved), false);
  for (const changed of [{ smtpHost: "evil.example" }, { smtpUser: "other" }]) {
    const next = { ...values, ...changed };
    assert.deepEqual(
      failure(() => parseMailSettings(form(next), saved)),
      { key: "settings.smtpPasswordAgain", field: "smtpPassword" },
    );
    assert.equal(
      parseMailSettings(form({ ...next, smtpPassword: "new" }), saved).smtpPassword,
      "new",
    );
    assert.equal(parseMailSettings(form({ ...next, clearPassword: "on" }), saved).smtpPassword, "");
  }
});

test("Overlong addresses are rejected without expensive pattern matching", () => {
  const mailTo = `a@${".".repeat(200_000)}@`;
  const start = performance.now();
  assert.deepEqual(
    failure(() => parseMailSettings(form({ warningDays: "30", mailTo }), null)),
    { key: "settings.invalidRecipient", field: "mailTo" },
  );
  // Without a length limit this input takes many seconds.
  assert.ok(performance.now() - start < 1000);
});

test("Without permission for the mail server only recipient, warning threshold and language are read", () => {
  const data = form({
    mailProvider: "smtp",
    smtpHost: "evil.example",
    smtpUser: "evil",
    clearPassword: "on",
    mailFrom: "evil@example.com",
    mailTo: "team@example.com",
    warningDays: "21",
    mailLocale: "de",
  });

  assert.deepEqual(parseMailNotificationSettings(data), {
    mailTo: "team@example.com",
    warningDays: 21,
    mailLocale: "de",
  });
});

test("Without permission for the mail server the recipient cannot be cleared", () => {
  assert.deepEqual(
    failure(() => parseMailNotificationSettings(form({ mailTo: "", warningDays: "21" }))),
    { key: "settings.invalidRecipient", field: "mailTo" },
  );
});
