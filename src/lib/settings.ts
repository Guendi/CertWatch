import "server-only";
import { observeSchedulerHealth } from "./audit";
import { loadStoredSettings } from "./data/settings";
import { resolveLocale } from "./i18n/locales";
import { defaultSettings } from "./settings-defaults";
import { isMailProvider } from "./mail-providers";
import { isHeartbeatFresh } from "./worker-heartbeat";
import type { MonitorSettings } from "@/types/settings";

/**
 * Returns only the data needed for the settings forms. Secrets are reduced to "present yes/no" and
 * never leave the server.
 */
export async function getSettings(): Promise<MonitorSettings> {
  await observeSchedulerHealth();
  const stored = await loadStoredSettings();
  const settings = stored ?? defaultSettings;
  return {
    mailProvider: isMailProvider(settings.mailProvider) ? settings.mailProvider : "smtp",
    googleClientId: settings.googleClientId,
    hasGoogleSecret: !!settings.googleClientSecret,
    googleAccount: settings.googleAccount,
    googleConnected: !!settings.googleRefreshToken,
    microsoftTenantId: settings.microsoftTenantId,
    microsoftClientId: settings.microsoftClientId,
    hasMicrosoftSecret: !!settings.microsoftClientSecret,
    microsoftAccount: settings.microsoftAccount,
    microsoftConnected: !!settings.microsoftRefreshToken,
    microsoftSecretExpiresAt: settings.microsoftSecretExpiresAt?.toISOString().slice(0, 10) ?? null,
    smtpHost: settings.smtpHost,
    smtpPort: settings.smtpPort,
    smtpSecure: settings.smtpSecure,
    smtpUser: settings.smtpUser,
    mailFrom: settings.mailFrom,
    mailTo: settings.mailTo,
    warningDays: settings.warningDays,
    mailLocale: resolveLocale(settings.mailLocale),
    scheduleFrequency: settings.scheduleFrequency,
    scheduleWeekday: settings.scheduleWeekday,
    scheduleTime: settings.scheduleTime,
    scheduleTimezone: settings.scheduleTimezone,
    nextRunAt: stored?.nextRunAt?.toISOString() ?? null,
    schedulerEnabled: settings.schedulerEnabled,
    hasPassword: !!settings.smtpPassword,
    lastRunAt: stored?.lastRunAt?.toISOString() ?? null,
    lastError: stored?.lastError ?? null,
    schedulerHeartbeatAt: stored?.schedulerHeartbeatAt?.toISOString() ?? null,
    workerOnline: isHeartbeatFresh(stored?.schedulerHeartbeatAt),
  };
}
