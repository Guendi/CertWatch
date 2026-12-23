import type { Prisma, Settings } from "../../generated/prisma/client";
import { db } from "../db";
import { DEFAULT_LOCALE } from "../i18n/locales";
import type { DbClient } from "./client";

/** The settings are a singleton; the fixed ID appears only here. */
const SETTINGS_ID = 1;
const where = { id: SETTINGS_ID };
/** The database default for `mailLocale` predates English as the default language. */
const newSettings = { ...where, mailLocale: DEFAULT_LOCALE };

/**
 * Fields set when saving; valid for creating and updating the singleton. Type alias instead of an
 * interface because it is an intersection of two Prisma types.
 */
export type SettingsInput = Prisma.SettingsUpdateInput & Prisma.SettingsCreateInput;

/**
 * Loads the stored record **with** encrypted secrets and tokens. Only for server-side processes
 * (sending mail, OAuth, scheduler, backup); the interface gets the cleaned view from
 * `getSettings()`.
 */
export function loadStoredSettings(client: DbClient = db): Promise<Settings | null> {
  return client.settings.findUnique({ where });
}

/** Retention period of the logs in days; 0 as long as nothing is stored. */
export async function loadLogRetentionDays() {
  const stored = await db.settings.findUnique({ where, select: { logRetentionDays: true } });
  return stored?.logRetentionDays ?? 0;
}

/** Saves fields and creates the singleton if it does not exist yet. */
export async function upsertSettings(data: SettingsInput) {
  await db.settings.upsert({ where, create: { ...newSettings, ...data }, update: data });
}

/** Changes fields of an existing singleton. */
export async function updateSettings(data: Prisma.SettingsUpdateInput) {
  await db.settings.update({ where, data });
}

/**
 * Replaces the settings during a backup import. Runtime state (last run, heartbeat, secret warning)
 * belongs to the old installation and is reset.
 */
export async function restoreSettings(
  settings: SettingsInput,
  nextRunAt: Date | null,
  client: DbClient = db,
) {
  await client.settings.upsert({
    where,
    create: { ...newSettings, ...settings, nextRunAt },
    update: {
      ...settings,
      nextRunAt,
      lastRunAt: null,
      lastError: null,
      schedulerHeartbeatAt: null,
      microsoftSecretWarnedAt: null,
    },
  });
}

/** Sets the first run only if none is planned yet and the scheduler stays enabled. */
export async function initializeNextRun(nextRunAt: Date) {
  await db.settings.updateMany({
    where: { ...where, schedulerEnabled: true, nextRunAt: null },
    data: { nextRunAt },
  });
}

/**
 * Claims a due run atomically: only the caller that still finds the expected time moves it and may
 * run the check. Several workers therefore never run twice.
 */
export async function claimScheduledRun(expected: Date, nextRunAt: Date) {
  const claimed = await db.settings.updateMany({
    where: { ...where, schedulerEnabled: true, nextRunAt: expected },
    data: { nextRunAt },
  });
  return claimed.count > 0;
}

/** Records time and result of the last scheduled run; null means success. */
export async function recordSchedulerRun(at: Date, error: string | null) {
  await db.settings.update({ where, data: { lastRunAt: at, lastError: error } });
}

/** Reports that the worker is running; creates the singleton in an empty database. */
export async function publishSchedulerHeartbeat(at = new Date()) {
  const data = { schedulerHeartbeatAt: at };
  await db.settings.upsert({ where, create: { ...newSettings, ...data }, update: data });
}

/** Signs off a worker that stopped cleanly; without a record nothing happens. */
export async function clearSchedulerHeartbeat() {
  await db.settings.updateMany({ where, data: { schedulerHeartbeatAt: null } });
}
