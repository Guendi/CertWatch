import { DEFAULT_LOCALE, type Locale } from "./i18n/locales";
import type { MailProvider } from "./mail-providers";

/** Initial values for new installations, without database access. */
export const defaultSettings = {
  mailProvider: "smtp" as MailProvider,
  smtpHost: "",
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: "",
  smtpPassword: "",
  googleClientId: "",
  googleClientSecret: "",
  googleRefreshToken: "",
  googleAccount: "",
  microsoftTenantId: "",
  microsoftClientId: "",
  microsoftClientSecret: "",
  microsoftRefreshToken: "",
  microsoftAccount: "",
  microsoftSecretExpiresAt: null as Date | null,
  mailFrom: "",
  mailTo: "",
  warningDays: 30,
  mailLocale: DEFAULT_LOCALE as Locale,
  scheduleFrequency: "daily",
  scheduleWeekday: 0,
  scheduleTime: "00:00",
  scheduleTimezone: "Europe/Zurich",
  schedulerEnabled: false,
};
