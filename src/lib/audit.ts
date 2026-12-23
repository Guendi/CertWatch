import { insertLogEntry } from "./data/audit-log";
import { loadStoredSettings } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { storageTranslator, type Translator } from "./i18n/translate";
import { isHeartbeatFresh, WORKER_TIMEOUT_MS } from "./worker-heartbeat";

/** Origin of a log entry; manual actions also carry the client IP and the signed-in user. */
export interface AuditContext {
  source: "manual" | "scheduler" | "system";
  ipAddress?: string | null;
  /** Username of the signed-in user; empty without a session. */
  username?: string | null;
}

interface LogEntry extends AuditContext {
  level?: "info" | "error";
  /** Machine-readable event name, e.g. "domain.added". */
  event: string;
  hostname?: string;
  message: string;
  /** Unique key: an entry with the same key is stored only once. */
  eventKey?: string;
}

/**
 * Never log Prisma queries or configuration values that contain credentials. Without a translator
 * the result is the text for the log, in the default language; server actions pass the browser's
 * language when they show the cause in a message.
 */
export function failureReason(error: unknown, t: Translator = storageTranslator): string {
  if (error && typeof error === "object" && "code" in error)
    return t("error.code", { code: String(error.code) });
  if (error instanceof Error && error.name.startsWith("Prisma")) return t("error.database");
  if (error instanceof AppError) return t(error.key, error.params);
  return error instanceof Error ? error.message.slice(0, 2000) : t("error.unknown");
}

/** Logging must not hide the original error; if the database is down, stderr remains. */
export async function writeLog(entry: LogEntry) {
  const data = { ...entry, level: entry.level ?? "info" };
  try {
    await insertLogEntry(data);
  } catch {
    console.error("Audit log could not be saved:", JSON.stringify(data));
  }
}

/** A stopped process cannot report anything itself; web requests detect missing heartbeats. */
export async function observeSchedulerHealth() {
  const settings = await loadStoredSettings();
  if (!settings?.schedulerEnabled) return;
  const heartbeat = settings.schedulerHeartbeatAt;
  if (isHeartbeatFresh(heartbeat)) return;
  const timeoutSeconds = WORKER_TIMEOUT_MS / 1000;
  await writeLog({
    source: "system",
    level: "error",
    event: "scheduler.unavailable",
    // An outage is reported only once per last heartbeat, no matter how often pages load.
    eventKey: `scheduler.unavailable:${heartbeat?.toISOString() ?? settings.nextRunAt?.toISOString() ?? "never"}`,
    message: heartbeat
      ? `Scheduler unreachable: no heartbeat since ${heartbeat.toISOString()} (limit: ${timeoutSeconds} seconds). Possible causes: process ended, machine switched off or database unreachable. The exact cause is unknown without a message from the process.`
      : "Scheduler enabled, but the worker has not reported. The worker was not started or has ended; the exact cause is unknown without a message from the process.",
  });
}
