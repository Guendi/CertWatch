import { z } from "zod";
import { DEFAULT_LOCALE, LOCALES } from "../i18n/locales";
import type { MessageKey } from "../i18n/messages/en";
import { checkboxSchema, formValues, integerSchema, plainTextSchema } from "../validation";

/** A single address; separators are excluded so that no headers can be injected. */
const EMAIL = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/;
const SMTP_HOST = /^[^\s/]{1,253}$/;
const CLIENT_ID = /^[A-Za-z0-9._-]{1,200}$/;
const TENANT_ID = /^[A-Za-z0-9.-]{1,100}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Maximum length before any pattern check (longest valid email address). The runtime of the address
 * pattern grows quadratically; without a limit a single input blocks the server.
 */
const PATTERN_MAX_LENGTH = 320;

/** Optional free text without control characters; a missing field counts as empty. */
function optionalText(max: number) {
  return plainTextSchema(max).default("");
}

/** Empty or matching the pattern; a missing field counts as empty. */
function optionalPattern(pattern: RegExp, error: MessageKey) {
  return z
    .string()
    .trim()
    .refine((value) => !value || (value.length <= PATTERN_MAX_LENGTH && pattern.test(value)), {
      error,
    })
    .default("");
}

/** Secrets are deliberately not trimmed; empty means "keep the stored value". */
const secretSchema = z.string().max(4000, { error: "settings.secretTooLong" }).default("");

/** Checks a date (YYYY-MM-DD) including the calendar day, e.g. no 30 February. */
function isExpiryDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    date.getUTCFullYear() >= 2000 &&
    date.getUTCFullYear() <= 2100
  );
}

/** Expiry date of the client secret as UTC midnight; empty means "not known". */
const expiryDateSchema = z
  .string()
  .trim()
  .refine((value) => !value || isExpiryDate(value), { error: "settings.invalidExpiry" })
  .default("")
  .transform((value) => (value ? new Date(`${value}T00:00:00Z`) : null));

/** Sender, recipient, warning threshold and language apply to all delivery methods. */
const recipientFields = {
  mailFrom: optionalPattern(EMAIL, "settings.invalidSender"),
  mailTo: optionalPattern(EMAIL, "settings.invalidRecipient"),
  warningDays: integerSchema(1, 3650, "settings.invalidWarningDays"),
  mailLocale: z.enum(LOCALES, { error: "settings.unknownMailLocale" }),
};

/**
 * Fields that can be changed even without access to the mail server; a recipient is then required.
 */
export const mailNotificationSchema = z.object({
  mailTo: recipientFields.mailTo.refine(Boolean, { error: "settings.invalidRecipient" }),
  warningDays: recipientFields.warningDays,
  mailLocale: recipientFields.mailLocale,
});

/** Text fields of a backup; the same limits as in the form, regardless of the delivery method. */
export const backupMailSchema = z.object({
  smtpHost: optionalPattern(SMTP_HOST, "settings.invalidSmtpHost"),
  smtpUser: optionalText(320),
  googleClientId: optionalPattern(CLIENT_ID, "settings.invalidClientId"),
  googleAccount: optionalText(320),
  microsoftTenantId: optionalPattern(TENANT_ID, "settings.invalidTenantId"),
  microsoftClientId: optionalPattern(CLIENT_ID, "settings.invalidClientId"),
  microsoftAccount: optionalText(320),
  mailFrom: recipientFields.mailFrom,
  mailTo: recipientFields.mailTo,
});

/** Whether a secret is already stored; the value itself never reaches the browser. */
export interface StoredSecrets {
  googleClientSecret: boolean;
  microsoftClientSecret: boolean;
}

/** A secret is usable if it is newly entered or stored and is not being cleared. */
function hasSecret(value: string, clear: boolean, stored: boolean) {
  return !clear && (!!value || stored);
}

/** Reports a required field of the selected delivery method. */
function requireField(ctx: z.RefinementCtx, field: string, present: boolean, error: MessageKey) {
  if (!present) ctx.addIssue({ code: "custom", message: error, path: [field] });
}

/**
 * Mail form, distinguished by delivery method: only the fields of the selected method are checked.
 * The hidden fields of other methods are dropped and therefore stay stored unchanged.
 */
export function mailSettingsSchema(stored: StoredSecrets) {
  const smtp = z
    .object({
      mailProvider: z.literal("smtp"),
      smtpHost: optionalPattern(SMTP_HOST, "settings.invalidSmtpHost"),
      smtpPort: integerSchema(1, 65535, "settings.invalidSmtpPort"),
      smtpSecure: checkboxSchema,
      smtpUser: optionalText(320),
      smtpPassword: secretSchema,
      clearPassword: checkboxSchema,
      ...recipientFields,
    })
    .superRefine((data, ctx) => {
      if (data.smtpPort === 587 && data.smtpSecure)
        ctx.addIssue({ code: "custom", message: "settings.port587Tls", path: ["smtpSecure"] });
      // Leaving everything empty is allowed (sending not set up yet), filling in only some is not.
      if (data.smtpHost || data.mailFrom || data.mailTo)
        for (const field of ["smtpHost", "mailFrom", "mailTo"] as const)
          requireField(ctx, field, !!data[field], "settings.smtpFieldRequired");
    });

  const google = z
    .object({
      mailProvider: z.literal("google"),
      googleClientId: optionalPattern(CLIENT_ID, "settings.invalidClientId"),
      googleClientSecret: secretSchema,
      clearGoogleSecret: checkboxSchema,
      disconnectGoogle: checkboxSchema,
      ...recipientFields,
    })
    .superRefine((data, ctx) => {
      requireField(ctx, "googleClientId", !!data.googleClientId, "settings.credentialRequired");
      requireField(
        ctx,
        "googleClientSecret",
        hasSecret(data.googleClientSecret, data.clearGoogleSecret, stored.googleClientSecret),
        "settings.credentialRequired",
      );
    });

  const microsoft = z
    .object({
      mailProvider: z.literal("microsoft-user"),
      microsoftTenantId: optionalPattern(TENANT_ID, "settings.invalidTenantId"),
      microsoftClientId: optionalPattern(CLIENT_ID, "settings.invalidClientId"),
      microsoftClientSecret: secretSchema,
      clearMicrosoftSecret: checkboxSchema,
      microsoftSecretExpiresAt: expiryDateSchema,
      disconnectMicrosoft: checkboxSchema,
      ...recipientFields,
    })
    .superRefine((data, ctx) => {
      requireField(
        ctx,
        "microsoftTenantId",
        !!data.microsoftTenantId,
        "settings.credentialRequired",
      );
      requireField(
        ctx,
        "microsoftClientId",
        !!data.microsoftClientId,
        "settings.credentialRequired",
      );
      requireField(
        ctx,
        "microsoftClientSecret",
        hasSecret(
          data.microsoftClientSecret,
          data.clearMicrosoftSecret,
          stored.microsoftClientSecret,
        ),
        "settings.credentialRequired",
      );
    });

  return z.discriminatedUnion("mailProvider", [smtp, google, microsoft], {
    error: "settings.unknownProvider",
  });
}

/** Checked input of the mail form, with different fields depending on the delivery method. */
export type MailFormData = z.output<ReturnType<typeof mailSettingsSchema>>;

/** Form values with the defaults for empty fields (SMTP, port 587, default language). */
export function mailFormInput(form: FormData) {
  const values = formValues(form);
  return {
    ...values,
    mailProvider: values.mailProvider?.trim() || "smtp",
    mailLocale: values.mailLocale?.trim() || DEFAULT_LOCALE,
    smtpPort: values.smtpPort?.trim() || "587",
  };
}

/**
 * Schedule form. The weekday is always checked, even if it is hidden for daily checks: it stays
 * stored and, as a select list, is always valid. Whether the time zone exists is checked by the
 * server when it calculates the next run.
 */
export const scheduleSchema = z.object({
  scheduleFrequency: z.enum(["daily", "weekly"], { error: "schedule.invalid" }),
  scheduleWeekday: z
    .string({ error: "schedule.invalid" })
    .regex(/^[0-6]$/, { error: "schedule.invalid" })
    .transform(Number),
  scheduleTime: z
    .string({ error: "schedule.invalidTime" })
    .trim()
    .regex(TIME, { error: "schedule.invalidTime" }),
  scheduleTimezone: z
    .string({ error: "schedule.invalidTimezone" })
    .trim()
    .min(1, { error: "schedule.invalidTimezone" })
    .max(100, { error: "schedule.invalidTimezone" }),
  schedulerEnabled: checkboxSchema,
});

/** Settings pages that each save their own form. */
export const settingsSectionSchema = z.enum(["mail", "scheduler"]);

/** Schema and prepared input for the form of a settings page (for the browser). */
export function settingsFormCheck(
  section: z.infer<typeof settingsSectionSchema>,
  form: FormData,
  stored: StoredSecrets,
  canEditMailServer: boolean,
) {
  if (section === "scheduler") return { schema: scheduleSchema, input: formValues(form) };
  return {
    schema: canEditMailServer ? mailSettingsSchema(stored) : mailNotificationSchema,
    input: mailFormInput(form),
  };
}
