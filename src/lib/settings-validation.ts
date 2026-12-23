import type { Settings } from "../generated/prisma/client";
import { AppError } from "./i18n/app-error";
import type { SecretField } from "./mail-providers";
import { isSameSmtpLogin } from "./mail-secrets";
import { nextScheduledRun } from "./schedule";
import {
  mailFormInput,
  mailNotificationSchema,
  mailSettingsSchema,
  scheduleSchema,
  type MailFormData,
} from "./schemas/settings";
import { formValues, onField, parseInput } from "./validation";

/** Validates only schedule fields and calculates the first future run. */
export function parseScheduleSettings(form: FormData) {
  const { schedulerEnabled, ...schedule } = parseInput(scheduleSchema, formValues(form));
  // Only the calculation shows whether the time zone exists.
  const nextRunAt = onField("scheduleTimezone", () => nextScheduledRun(schedule));
  return { ...schedule, schedulerEnabled, nextRunAt: schedulerEnabled ? nextRunAt : null };
}

/** Stored state that the mail check needs for secrets and account connections. */
export type StoredMailSettings = Pick<
  Settings,
  | "smtpHost"
  | "smtpUser"
  | "smtpPassword"
  | "googleClientId"
  | "googleClientSecret"
  | "microsoftTenantId"
  | "microsoftClientId"
  | "microsoftClientSecret"
  | "microsoftSecretExpiresAt"
>;

/**
 * Takes over a secret only if it was entered; the checkbox clears it explicitly. Secrets are
 * deliberately not trimmed.
 */
function secretUpdate<K extends SecretField>(
  field: K,
  value: string,
  clear: boolean,
): Partial<Record<K, string>> {
  if (clear) return { [field]: "" } as Record<K, string>;
  return value ? ({ [field]: value } as Record<K, string>) : {};
}

/** Fields of the selected delivery method; fields of other methods stay unchanged. */
function providerUpdate(data: MailFormData) {
  switch (data.mailProvider) {
    case "smtp":
      return {
        smtpHost: data.smtpHost,
        smtpPort: data.smtpPort,
        smtpSecure: data.smtpSecure,
        smtpUser: data.smtpUser,
        ...secretUpdate("smtpPassword", data.smtpPassword, data.clearPassword),
      };
    case "google":
      return {
        googleClientId: data.googleClientId,
        ...secretUpdate("googleClientSecret", data.googleClientSecret, data.clearGoogleSecret),
        ...(data.disconnectGoogle ? { googleRefreshToken: "", googleAccount: "" } : {}),
      };
    case "microsoft-user":
      return {
        microsoftTenantId: data.microsoftTenantId,
        microsoftClientId: data.microsoftClientId,
        microsoftSecretExpiresAt: data.microsoftSecretExpiresAt,
        ...secretUpdate(
          "microsoftClientSecret",
          data.microsoftClientSecret,
          data.clearMicrosoftSecret,
        ),
        ...(data.disconnectMicrosoft ? { microsoftRefreshToken: "", microsoftAccount: "" } : {}),
      };
  }
}

/**
 * Requires the SMTP password again when server or user change. Otherwise the next delivery would
 * send the stored password to an arbitrary new server.
 */
function requirePasswordForNewLogin(data: MailFormData, stored: StoredMailSettings | null) {
  if (data.mailProvider !== "smtp" || data.smtpPassword || data.clearPassword) return;
  if (stored?.smtpPassword && !isSameSmtpLogin(data, stored))
    throw new AppError("settings.smtpPasswordAgain", undefined, "smtpPassword");
}

/**
 * Validates the mail form against the stored state and returns the fields to save. A token belongs
 * to exactly one app registration and is discarded when the client or tenant ID changes; only what
 * the form actually saves is compared.
 */
export function parseMailSettings(form: FormData, stored: StoredMailSettings | null) {
  const data = parseInput(
    mailSettingsSchema({
      googleClientSecret: !!stored?.googleClientSecret,
      microsoftClientSecret: !!stored?.microsoftClientSecret,
    }),
    mailFormInput(form),
  );
  requirePasswordForNewLogin(data, stored);
  const update: MailSettingsUpdate = {
    mailProvider: data.mailProvider,
    mailFrom: data.mailFrom,
    mailTo: data.mailTo,
    warningDays: data.warningDays,
    mailLocale: data.mailLocale,
    ...providerUpdate(data),
  };
  if (stored && data.mailProvider === "google" && data.googleClientId !== stored.googleClientId)
    Object.assign(update, { googleRefreshToken: "", googleAccount: "" });
  if (
    stored &&
    data.mailProvider === "microsoft-user" &&
    (data.microsoftClientId !== stored.microsoftClientId ||
      data.microsoftTenantId !== stored.microsoftTenantId)
  )
    Object.assign(update, { microsoftRefreshToken: "", microsoftAccount: "" });
  // New expiry date (usually a new secret): the warning email must be able to come again for it.
  if (
    stored &&
    data.mailProvider === "microsoft-user" &&
    (data.microsoftSecretExpiresAt?.getTime() ?? null) !==
      (stored.microsoftSecretExpiresAt?.getTime() ?? null)
  )
    Object.assign(update, { microsoftSecretWarnedAt: null });
  return update;
}

/**
 * Reads only recipient, warning threshold and language; submitted mail server fields are dropped.
 */
export function parseMailNotificationSettings(form: FormData) {
  return parseInput(mailNotificationSchema, mailFormInput(form));
}

/** Mail fields to save; which of them are included depends on the delivery method. */
export type MailSettingsUpdate = Partial<
  Pick<
    Settings,
    | "mailProvider"
    | "mailFrom"
    | "mailTo"
    | "warningDays"
    | "mailLocale"
    | "smtpHost"
    | "smtpPort"
    | "smtpSecure"
    | "smtpUser"
    | "smtpPassword"
    | "googleClientId"
    | "googleClientSecret"
    | "googleRefreshToken"
    | "googleAccount"
    | "microsoftTenantId"
    | "microsoftClientId"
    | "microsoftClientSecret"
    | "microsoftSecretExpiresAt"
    | "microsoftSecretWarnedAt"
    | "microsoftRefreshToken"
    | "microsoftAccount"
  >
>;
