import { normalizeDomain } from "./certificates";
import { nextScheduledRun } from "./schedule";
import { inTransaction, type DbClient } from "./data/client";
import { createDomain, deleteAllDomains, listDomainsForBackup } from "./data/domains";
import { deleteAllGroups } from "./data/groups";
import { loadStoredSettings, restoreSettings } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { DEFAULT_LOCALE, isLocale } from "./i18n/locales";
import { isMailProvider, SECRET_FIELDS, type MailProvider } from "./mail-providers";
import {
  exportMailSecret,
  isSameSmtpLogin,
  readBackupSecret,
  type MailSecrets,
  type SmtpLogin,
} from "./mail-secrets";
import { groupNameSchema } from "./schemas/group";
import { backupMailSchema } from "./schemas/settings";
import { isEncryptedSecret } from "./secret-crypto";
import { defaultSettings } from "./settings-defaults";

/**
 * Version 2 adds the delivery methods, version 3 the email language. Older backups can still be
 * imported; missing fields get their default values.
 */
const BACKUP_VERSION = 3;
const SUPPORTED_VERSIONS = [1, 2, 3];

/** Exported domain; check results are created anew after the import. */
interface BackupDomain {
  hostname: string;
  groupName: string | null;
}

/**
 * Exported settings; secrets are encrypted with SETTINGS_ENCRYPTION_KEY. Deliberately a type alias
 * instead of an interface: the values are built with Object.fromEntries, and only type aliases are
 * compatible with its index signature.
 */
type BackupSettings = {
  mailProvider: MailProvider;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  googleClientId: string;
  googleClientSecret: string;
  googleRefreshToken: string;
  googleAccount: string;
  microsoftTenantId: string;
  microsoftClientId: string;
  microsoftClientSecret: string;
  microsoftRefreshToken: string;
  microsoftAccount: string;
  /** ISO timestamp in the JSON; stored as a date again on import. */
  microsoftSecretExpiresAt: string | Date | null;
  mailFrom: string;
  mailTo: string;
  warningDays: number;
  mailLocale: string;
  scheduleFrequency: string;
  scheduleWeekday: number;
  scheduleTime: string;
  scheduleTimezone: string;
  schedulerEnabled: boolean;
};

const SETTINGS_KEYS = Object.keys(defaultSettings) as (keyof BackupSettings)[];

/** Fields unrelated to the mail server; only administrators may import any other field. */
const UNPRIVILEGED_KEYS: (keyof BackupSettings)[] = [
  "mailTo",
  "warningDays",
  "mailLocale",
  "scheduleFrequency",
  "scheduleWeekday",
  "scheduleTime",
  "scheduleTimezone",
  "schedulerEnabled",
];

/** Structure of a backup file. */
export interface CertificateBackup {
  format: "certwatch-backup";
  version: number;
  exportedAt: string;
  domains: BackupDomain[];
  settings: BackupSettings;
}

/** Creates a portable export; password, client secrets and tokens stay encrypted. */
export async function createBackup(): Promise<CertificateBackup> {
  const [domains, stored] = await Promise.all([listDomainsForBackup(), loadStoredSettings()]);
  const source = stored ?? defaultSettings;
  const settings = Object.fromEntries(
    SETTINGS_KEYS.map((key) => [key, source[key]]),
  ) as BackupSettings;
  for (const field of SECRET_FIELDS) settings[field] = exportMailSecret(field, settings);
  return {
    format: "certwatch-backup",
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    domains,
    settings,
  };
}

/** Checks unknown JSON completely before existing data is replaced. */
export function parseBackup(input: string): CertificateBackup {
  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch {
    throw new AppError("backup.invalidJson");
  }
  if (!value || typeof value !== "object") throw new AppError("backup.invalidFormat");
  const backup = value as Partial<CertificateBackup>;
  if (
    backup.format !== "certwatch-backup" ||
    !SUPPORTED_VERSIONS.includes(backup.version as number)
  )
    throw new AppError("backup.unsupportedVersion");
  if (!Array.isArray(backup.domains) || !backup.settings || typeof backup.settings !== "object")
    throw new AppError("backup.missingData");
  const domains = parseBackupDomains(backup.domains);
  // Version 1 only knew SMTP, version 2 had no email language yet; missing fields get the
  // default values. From version 3 on, every field must be present.
  const s = {
    ...(backup.version === 1 ? defaultSettings : {}),
    ...(backup.version === 2 ? { mailLocale: DEFAULT_LOCALE } : {}),
    ...(backup.settings as Partial<BackupSettings>),
  } as BackupSettings;
  const mail = backupMailSchema.safeParse(s);
  const strings = SETTINGS_KEYS.filter((key) => typeof defaultSettings[key] === "string");
  if (
    strings.some((key) => typeof s[key] !== "string") ||
    !mail.success ||
    !isMailProvider(s.mailProvider) ||
    !isLocale(s.mailLocale) ||
    !Number.isInteger(s.smtpPort) ||
    s.smtpPort < 1 ||
    s.smtpPort > 65535 ||
    !Number.isInteger(s.warningDays) ||
    s.warningDays < 1 ||
    s.warningDays > 3650 ||
    !Number.isInteger(s.scheduleWeekday) ||
    typeof s.smtpSecure !== "boolean" ||
    typeof s.schedulerEnabled !== "boolean" ||
    SECRET_FIELDS.some((field) => !isEncryptedSecret(s[field])) ||
    !validOptionalDate(s.microsoftSecretExpiresAt)
  )
    throw new AppError("backup.invalidSettings");
  nextScheduledRun(s);
  // Only take over known fields so that no foreign columns reach the database.
  const checked = { ...s, ...mail.data };
  const settings = Object.fromEntries(
    SETTINGS_KEYS.map((key) => [key, checked[key]]),
  ) as BackupSettings;
  settings.microsoftSecretExpiresAt = s.microsoftSecretExpiresAt
    ? new Date(s.microsoftSecretExpiresAt)
    : null;
  return { ...(backup as CertificateBackup), domains, settings };
}

/**
 * Checks the domains with the same normalization as the domain form (lower case, Punycode, no IPs,
 * optional TLS ports). Duplicates are only detected after normalization, so that e.g. "Example.com"
 * and "example.com" count as the same domain.
 */
function parseBackupDomains(input: unknown[]): BackupDomain[] {
  const hostnames = new Set<string>();
  return input.map((entry) => {
    const domain = entry as Partial<BackupDomain> | null;
    const hostname = backupHostname(domain?.hostname);
    const groupName = backupGroupName(domain?.groupName);
    if (hostnames.has(hostname)) throw new AppError("backup.duplicateDomain", { hostname });
    hostnames.add(hostname);
    return { hostname, groupName };
  });
}

/**
 * Checks a group name from the backup with the same schema as the forms (length, control
 * characters, NFC). null and an empty name mean "No group".
 */
function backupGroupName(value: unknown) {
  if (value === null) return null;
  const parsed = groupNameSchema.safeParse(value);
  if (!parsed.success) throw new AppError("backup.invalidGroup");
  return parsed.data || null;
}

/** Normalizes a hostname from the backup or rejects it, naming the value. */
function backupHostname(value: unknown) {
  if (typeof value !== "string") throw new AppError("backup.invalidDomain");
  try {
    return normalizeDomain(value);
  } catch {
    // Shortened so that a manipulated file cannot write overlong texts to the log.
    throw new AppError("backup.invalidDomainValue", { value: value.slice(0, 100) });
  }
}

/** Accepts null or an ISO timestamp; older backups do not contain the field. */
function validOptionalDate(value: unknown) {
  return (
    value === null ||
    value === undefined ||
    (typeof value === "string" && !Number.isNaN(Date.parse(value)))
  );
}

/**
 * Checks whether all credentials can be read with the current key and belong to their field or SMTP
 * server. Backups from earlier versions without this binding count as unreadable.
 */
export function canDecryptBackupSecrets(backup: CertificateBackup) {
  try {
    for (const field of SECRET_FIELDS) readBackupSecret(field, backup.settings);
    return true;
  } catch {
    return false;
  }
}

/**
 * Local credentials that an import without credentials keeps. If the backup names a different SMTP
 * server or user, the password is dropped so that it is not sent there.
 */
export function preservedSecrets(current: MailSecrets | null, imported: SmtpLogin) {
  const secrets = Object.fromEntries(
    SECRET_FIELDS.map((field) => [field, current?.[field] ?? ""]),
  ) as Pick<MailSecrets, (typeof SECRET_FIELDS)[number]>;
  if (current && !isSameSmtpLogin(current, imported)) secrets.smtpPassword = "";
  return secrets;
}

/**
 * Imported settings with the mail server, accounts and sender of this installation. Otherwise a
 * backup could do the same damage as the locked form.
 */
export function withLocalMailServer(
  imported: BackupSettings,
  current: Partial<BackupSettings> | null,
): BackupSettings {
  const source = { ...defaultSettings, ...current };
  const local = SETTINGS_KEYS.filter((key) => !UNPRIVILEGED_KEYS.includes(key));
  return { ...imported, ...Object.fromEntries(local.map((key) => [key, source[key]])) };
}

/** What an import keeps from the existing installation. */
export interface RestoreOptions {
  /** Local credentials instead of the unreadable ones from the backup. */
  preserveSecrets?: boolean;
  /** Mail server, accounts and sender; for users without the permission `mail.server`. */
  preserveMailServer?: boolean;
}

/** Replaces domains and configuration atomically and can keep local mail settings. */
export async function restoreBackup(
  backup: CertificateBackup,
  { preserveSecrets = false, preserveMailServer = false }: RestoreOptions = {},
) {
  const nextRunAt = backup.settings.schedulerEnabled ? nextScheduledRun(backup.settings) : null;
  await inTransaction(async (tx) => {
    const settings = await settingsToRestore(backup.settings, tx, {
      preserveSecrets,
      preserveMailServer,
    });
    await deleteAllDomains(tx);
    await deleteAllGroups(tx);
    // Hostnames have already been normalized in parseBackup.
    for (const domain of backup.domains) await createDomain(domain.hostname, domain.groupName, tx);
    await restoreSettings(settings, nextRunAt, tx);
  });
}

/** Combines the imported settings with the values that should be kept. */
async function settingsToRestore(
  imported: BackupSettings,
  client: DbClient,
  { preserveSecrets, preserveMailServer }: RestoreOptions,
) {
  if (!preserveSecrets && !preserveMailServer) return imported;
  const current = await loadStoredSettings(client);
  if (preserveMailServer)
    return withLocalMailServer(imported, current as Partial<BackupSettings> | null);
  // Account and expiry date belong to the token and secret and are kept together with them.
  return {
    ...imported,
    ...preservedSecrets(current, imported),
    googleAccount: current?.googleAccount ?? "",
    microsoftAccount: current?.microsoftAccount ?? "",
    microsoftSecretExpiresAt: current?.microsoftSecretExpiresAt ?? null,
  };
}
