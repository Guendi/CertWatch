import { MILLISECONDS_PER_DAY } from "./date-format";
import { deleteLogsBefore } from "./data/audit-log";
import { loadLogRetentionDays } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { MAX_RETENTION_DAYS } from "./schemas/logs";

/** 0 days disable automatic deletion. */
export function retentionCutoff(days: number, now = new Date()) {
  if (!Number.isInteger(days) || days < 0 || days > MAX_RETENTION_DAYS)
    throw new AppError("logs.retentionInvalid");

  return days === 0 ? null : new Date(now.getTime() - days * MILLISECONDS_PER_DAY);
}

/** Runs in the worker even when certificate checks are disabled. */
export async function pruneLogs() {
  const cutoff = retentionCutoff(await loadLogRetentionDays());
  if (cutoff) await deleteLogsBefore(cutoff);
}
