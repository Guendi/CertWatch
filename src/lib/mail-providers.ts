import type { MessageKey } from "./i18n/messages/en";

/** Delivery methods; also used in the browser, therefore without server imports. */
export const MAIL_PROVIDERS = ["smtp", "google", "microsoft-user"] as const;

export type MailProvider = (typeof MAIL_PROVIDERS)[number];

/** Delivery methods whose refresh token comes from a one-time sign-in in the browser. */
export type ConsentProvider = Exclude<MailProvider, "smtp">;

/** Translation key of the label for each delivery method. */
export const MAIL_PROVIDER_LABEL_KEYS = {
  smtp: "mail.provider.smtp",
  google: "mail.provider.google",
  "microsoft-user": "mail.provider.microsoft",
} as const satisfies Record<MailProvider, MessageKey>;

/** All fields that are stored encrypted; applies to saving, backup and import. */
export const SECRET_FIELDS = [
  "smtpPassword",
  "googleClientSecret",
  "googleRefreshToken",
  "microsoftClientSecret",
  "microsoftRefreshToken",
] as const;

export type SecretField = (typeof SECRET_FIELDS)[number];

/** Checks unknown input for a supported delivery method. */
export function isMailProvider(value: unknown): value is MailProvider {
  return typeof value === "string" && (MAIL_PROVIDERS as readonly string[]).includes(value);
}

/** Detects delivery methods with a sign-in button. */
export function isConsentProvider(value: unknown): value is ConsentProvider {
  return value === "google" || value === "microsoft-user";
}

/** Days before the client secret expires from which warnings and reminders start. */
export const SECRET_REMINDER_DAYS = 30;

/** Path of the OAuth redirect; must be registered with the provider exactly like this. */
export const OAUTH_CALLBACK_PATH = "/api/mail-oauth/callback";
