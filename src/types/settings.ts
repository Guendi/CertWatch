import type { Schedule } from "@/lib/schedule";
import type { Locale } from "@/lib/i18n/locales";
import type { MailProvider } from "@/lib/mail-providers";

/** Permitted settings pages and their separately saved form sections. */
export type SettingsSection = "mail" | "scheduler";

/** Safe view of the settings: passwords, secrets and tokens stay on the server. */
export interface MonitorSettings extends Schedule {
  mailProvider: MailProvider;
  googleClientId: string;
  hasGoogleSecret: boolean;
  googleAccount: string;
  googleConnected: boolean;
  microsoftTenantId: string;
  microsoftClientId: string;
  hasMicrosoftSecret: boolean;
  microsoftAccount: string;
  microsoftConnected: boolean;
  /** Expiry date of the client secret as YYYY-MM-DD or null. */
  microsoftSecretExpiresAt: string | null;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  mailFrom: string;
  mailTo: string;
  warningDays: number;
  /** Language of the warning and report emails. */
  mailLocale: Locale;
  nextRunAt: string | null;
  schedulerEnabled: boolean;
  /** An SMTP password is stored (the value itself is never sent to the client). */
  hasPassword: boolean;
  lastRunAt: string | null;
  lastError: string | null;
  schedulerHeartbeatAt: string | null;
  /** The last heartbeat is more recent than the outage threshold. */
  workerOnline: boolean;
}

/** Consistent feedback from server-side save and send actions. */
export interface ActionResult {
  error?: string;
  /** Form field that `error` belongs to; without a field, the error concerns the whole action. */
  field?: string;
  success?: string;
  /** ID of a newly created record, so that the interface can select it. */
  id?: string;
}
