import type { MonitorSettings } from "@/types/settings";

/** The fields that determine whether mail can be sent. */
export type MailReadinessFields = Pick<
  MonitorSettings,
  "mailProvider" | "mailTo" | "mailFrom" | "smtpHost" | "googleConnected" | "microsoftConnected"
>;

/**
 * Uses the stored fields to check whether sending would be possible (the same required fields as in
 * sendMail). This is not a test delivery: reachability and credentials remain unchecked.
 */
export function isMailConfigured(settings: MailReadinessFields) {
  if (!settings.mailTo) return false;
  switch (settings.mailProvider) {
    case "smtp":
      return !!(settings.smtpHost && settings.mailFrom);
    case "google":
      return settings.googleConnected;
    case "microsoft-user":
      return settings.microsoftConnected;
  }
}
