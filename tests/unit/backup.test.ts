import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
// The import only creates the Prisma client; parseBackup and canDecryptBackupSecrets need no database.
import {
  canDecryptBackupSecrets,
  parseBackup,
  preservedSecrets,
  withLocalMailServer,
} from "../../src/lib/backup";
import { encryptMailSecret } from "../../src/lib/mail-secrets";
import { defaultSettings } from "../../src/lib/settings-defaults";

// Fixed test keys (32 bytes each as 64 hex characters); never use real keys.
const KEY_A = "c3".repeat(32);
const KEY_B = "d4".repeat(32);

type BackupOverrides = {
  format?: string;
  version?: number;
  domains?: unknown[];
  settings?: Record<string, unknown>;
};

/** Creates a valid backup (version 3) as JSON text; overrides replace individual parts. */
function backupJson(overrides: BackupOverrides = {}) {
  return JSON.stringify({
    format: overrides.format ?? "certwatch-backup",
    version: overrides.version ?? 3,
    exportedAt: "2026-10-01T12:00:00.000Z",
    domains: overrides.domains ?? [
      { hostname: "example.com", groupName: "Customers" },
      { hostname: "example.org", groupName: null },
    ],
    settings: { ...defaultSettings, ...overrides.settings },
  });
}

/** Sets SETTINGS_ENCRYPTION_KEY for one test and restores the previous value afterwards. */
function useKey(t: TestContext, key: string) {
  const previous = process.env.SETTINGS_ENCRYPTION_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.SETTINGS_ENCRYPTION_KEY;
    else process.env.SETTINGS_ENCRYPTION_KEY = previous;
  });
  process.env.SETTINGS_ENCRYPTION_KEY = key;
}

test("A valid backup is read with domains and settings", () => {
  const backup = parseBackup(backupJson());

  assert.deepEqual(
    backup.domains.map((domain) => domain.hostname),
    ["example.com", "example.org"],
  );
  assert.equal(backup.settings.smtpPort, 587);
});

test("A file without valid JSON is rejected", () => {
  assert.throws(() => parseBackup("{ not json"), /does not contain valid JSON/);
});

test("JSON without an object is rejected as an invalid format", () => {
  assert.throws(() => parseBackup("null"), /Invalid backup format/);
});

test("A foreign file format is rejected", () => {
  assert.throws(
    () => parseBackup(backupJson({ format: "another-tool" })),
    /backup version is not supported/,
  );
});

test("An unknown backup version is rejected", () => {
  assert.throws(() => parseBackup(backupJson({ version: 4 })), /backup version is not supported/);
});

test("An invalid domain name is rejected", () => {
  const domains = [{ hostname: "not a host!", groupName: null }];

  assert.throws(() => parseBackup(backupJson({ domains })), /invalid domain name/);
});

test("Duplicate domains are rejected", () => {
  const domains = [
    { hostname: "example.com", groupName: null },
    { hostname: "example.com", groupName: "Customers" },
  ];

  assert.throws(() => parseBackup(backupJson({ domains })), /“example\.com” more than once/);
});

test("Domains that differ only in spelling count as duplicates", () => {
  const domains = [
    { hostname: "example.com", groupName: null },
    { hostname: "Example.COM", groupName: null },
  ];

  assert.throws(() => parseBackup(backupJson({ domains })), /“example\.com” more than once/);
});

// Default port and missing port must not bypass the uniqueness check.
test("An explicit TLS default port counts as a duplicate, other ports remain separate targets", () => {
  const domains = [
    { hostname: "example.com", groupName: null },
    { hostname: "example.com:443", groupName: null },
  ];
  assert.throws(() => parseBackup(backupJson({ domains })), /more than once/);
  domains[1].hostname = "example.com:4432";
  assert.deepEqual(
    parseBackup(backupJson({ domains })).domains.map(({ hostname }) => hostname),
    ["example.com", "example.com:4432"],
  );
});

test("Hostnames are normalized as in the domain form", () => {
  const domains = [
    { hostname: "Example.COM", groupName: null },
    { hostname: "müller.de", groupName: null },
    { hostname: "Example.NET:4432", groupName: null },
  ];

  const backup = parseBackup(backupJson({ domains }));

  // Lowercase and Punycode: the same spelling as when adding through the form.
  assert.deepEqual(
    backup.domains.map((domain) => domain.hostname),
    ["example.com", "xn--mller-kva.de", "example.net:4432"],
  );
});

test("Values rejected by the domain form are rejected on import as well", () => {
  for (const hostname of [
    "...",
    "-abc-",
    "a..b.com",
    "localhost",
    "127.0.0.1",
    "example.com:0",
    "example.com:65536",
  ]) {
    const domains = [{ hostname, groupName: null }];

    assert.throws(
      () => parseBackup(backupJson({ domains })),
      /invalid domain name/,
      `"${hostname}" should have been rejected`,
    );
  }
});

test("The error message names the invalid domain name in shortened form", () => {
  const domains = [{ hostname: `${"x".repeat(150)}!`, groupName: null }];

  assert.throws(
    () => parseBackup(backupJson({ domains })),
    (error: Error) => error.message.includes(`“${"x".repeat(100)}”`),
  );
});

test("A group name with more than 80 characters is rejected", () => {
  const domains = [{ hostname: "example.com", groupName: "a".repeat(81) }];

  assert.throws(() => parseBackup(backupJson({ domains })), /invalid group name/);
});

test("A group name with control characters is rejected as in the form", () => {
  const domains = [
    { hostname: "example.com", groupName: `Custo${String.fromCodePoint(0x0a)}mers` },
  ];

  assert.throws(() => parseBackup(backupJson({ domains })), /invalid group name/);
});

test("Group names are cleaned up as in the form; empty means no group", () => {
  const domains = [
    { hostname: "example.com", groupName: "  Customers  " },
    { hostname: "example.org", groupName: "   " },
  ];

  const backup = parseBackup(backupJson({ domains }));

  assert.deepEqual(
    backup.domains.map((domain) => domain.groupName),
    ["Customers", null],
  );
});

test("An invalid SMTP port is rejected", () => {
  assert.throws(() => parseBackup(backupJson({ settings: { smtpPort: 0 } })), /invalid settings/);
  assert.throws(
    () => parseBackup(backupJson({ settings: { smtpPort: 65536 } })),
    /invalid settings/,
  );
});

test("An unencrypted secret in the backup is rejected", () => {
  assert.throws(
    () => parseBackup(backupJson({ settings: { smtpPassword: "plaintext" } })),
    /invalid settings/,
  );
});

test("An invalid expiry date of the client secret is rejected", () => {
  assert.throws(
    () => parseBackup(backupJson({ settings: { microsoftSecretExpiresAt: "not a date" } })),
    /invalid settings/,
  );
});

test("A version 1 backup with SMTP fields only gets default values for new fields", () => {
  // Version 1 knew neither delivery methods nor OAuth fields.
  const json = JSON.stringify({
    format: "certwatch-backup",
    version: 1,
    exportedAt: "2025-01-01T00:00:00.000Z",
    domains: [],
    settings: { smtpHost: "smtp.example.com", smtpPort: 465, smtpSecure: true },
  });

  const backup = parseBackup(json);

  assert.equal(backup.settings.smtpHost, "smtp.example.com");
  assert.equal(backup.settings.smtpPort, 465);
  assert.equal(backup.settings.mailProvider, "smtp");
  assert.equal(backup.settings.googleClientId, "");
  assert.equal(backup.settings.microsoftSecretExpiresAt, null);
});

test("A version 2 backup with missing fields is not silently completed", () => {
  const json = JSON.stringify({
    format: "certwatch-backup",
    version: 2,
    exportedAt: "2026-01-01T00:00:00.000Z",
    domains: [],
    settings: { smtpHost: "smtp.example.com" },
  });

  assert.throws(() => parseBackup(json), /invalid settings/);
});

test("Unknown settings fields are dropped when reading", () => {
  const backup = parseBackup(backupJson({ settings: { adminPassword: "x", id: 99 } }));

  assert.equal("adminPassword" in backup.settings, false);
  assert.equal("id" in backup.settings, false);
});

test("The expiry date of the client secret is read as a date", () => {
  const settings = { microsoftSecretExpiresAt: "2027-03-31T00:00:00.000Z" };

  const backup = parseBackup(backupJson({ settings }));

  assert.ok(backup.settings.microsoftSecretExpiresAt instanceof Date);
  assert.equal(
    (backup.settings.microsoftSecretExpiresAt as Date).toISOString(),
    "2027-03-31T00:00:00.000Z",
  );
});

/** SMTP credentials with a password that belongs to exactly this server and user. */
function smtpSettings() {
  const login = { smtpHost: "smtp.example.com", smtpUser: "mailer" };
  return { ...login, smtpPassword: encryptMailSecret("smtpPassword", "secret", login) };
}

test("Secrets can be decrypted with the same key", (t) => {
  useKey(t, KEY_A);
  const backup = parseBackup(backupJson({ settings: smtpSettings() }));

  assert.equal(canDecryptBackupSecrets(backup), true);
});

test("Secrets can no longer be decrypted after the key has changed", (t) => {
  useKey(t, KEY_A);
  const backup = parseBackup(backupJson({ settings: smtpSettings() }));

  process.env.SETTINGS_ENCRYPTION_KEY = KEY_B;

  assert.equal(canDecryptBackupSecrets(backup), false);
});

/** Settings without the email language, as contained in backups before version 3. */
function settingsWithoutMailLocale() {
  const { mailLocale: _omitted, ...settings } = defaultSettings;
  return settings;
}

test("A version 2 backup without an email language gets English", () => {
  const json = JSON.stringify({
    format: "certwatch-backup",
    version: 2,
    exportedAt: "2026-01-01T00:00:00.000Z",
    domains: [],
    settings: settingsWithoutMailLocale(),
  });

  assert.equal(parseBackup(json).settings.mailLocale, "en");
});

test("A version 3 backup without an email language is rejected", () => {
  const json = JSON.stringify({
    format: "certwatch-backup",
    version: 3,
    exportedAt: "2026-01-01T00:00:00.000Z",
    domains: [],
    settings: settingsWithoutMailLocale(),
  });

  assert.throws(() => parseBackup(json), /invalid settings/);
});

test("The stored email language is imported, an unknown one is rejected", () => {
  assert.equal(
    parseBackup(backupJson({ settings: { mailLocale: "de" } })).settings.mailLocale,
    "de",
  );
  assert.throws(
    () => parseBackup(backupJson({ settings: { mailLocale: "fr" } })),
    /invalid settings/,
  );
});

test("An SMTP server changed in the backup makes the password unreadable", (t) => {
  useKey(t, KEY_A);
  const settings = { ...smtpSettings(), smtpHost: "evil.example" };

  assert.equal(canDecryptBackupSecrets(parseBackup(backupJson({ settings }))), false);
});

test("Secrets in the earlier format without binding are not imported", (t) => {
  useKey(t, KEY_A);
  const settings = { smtpPassword: "enc:v1:aXY:dGFn:ZGF0YQ" };

  assert.equal(canDecryptBackupSecrets(parseBackup(backupJson({ settings }))), false);
});

test("Importing without credentials keeps the SMTP password only for the same server", (t) => {
  useKey(t, KEY_A);
  const current = { ...defaultSettings, ...smtpSettings(), googleRefreshToken: "token" };

  const same = preservedSecrets(current, current);
  const redirected = preservedSecrets(current, { ...current, smtpHost: "evil.example" });

  assert.equal(same.smtpPassword, current.smtpPassword);
  assert.equal(redirected.smtpPassword, "");
  assert.equal(redirected.googleRefreshToken, "token");
});

test("Without permission for the mail server the import takes over neither server nor sender nor accounts", () => {
  const local = {
    ...defaultSettings,
    smtpHost: "smtp.company.example",
    mailFrom: "app@company.example",
  };
  const { settings } = parseBackup(
    backupJson({
      settings: {
        mailProvider: "google",
        smtpHost: "evil.example",
        mailFrom: "evil@example.com",
        googleAccount: "evil@example.com",
        mailTo: "team@example.com",
        warningDays: 21,
        scheduleTime: "06:15",
      },
    }),
  );

  assert.deepEqual(withLocalMailServer(settings, local), {
    ...local,
    mailTo: "team@example.com",
    warningDays: 21,
    scheduleTime: "06:15",
  });
});

test("Without stored settings the mail server stays empty on import", () => {
  const { settings } = parseBackup(backupJson({ settings: { smtpHost: "evil.example" } }));

  assert.equal(withLocalMailServer(settings, null).smtpHost, "");
});

test("Mail fields of a backup follow the same rules as the form", () => {
  for (const settings of [
    { smtpHost: "smtp.example.com/path" },
    { smtpUser: "name\nBcc: x@example.com" },
    { mailFrom: "a@example.com, b@example.com" },
    { mailTo: "not-an-email" },
    { microsoftTenantId: "../common" },
  ])
    assert.throws(
      () => parseBackup(backupJson({ settings })),
      /invalid settings/,
      JSON.stringify(settings),
    );
});
