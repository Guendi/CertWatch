import {
  claimScheduledRun,
  initializeNextRun,
  loadStoredSettings,
  recordSchedulerRun,
} from "./data/settings";
import type { AuditContext } from "./audit";
import { checkDomains, sendWarnings } from "./monitor";
import { nextScheduledRun } from "./schedule";

const CONTEXT: AuditContext = { source: "scheduler" };

/** Claiming the run atomically prevents duplicate scheduled runs with several workers. */
export async function runScheduledCheck() {
  const settings = await loadStoredSettings();
  const now = new Date();
  if (!settings?.schedulerEnabled || (settings.nextRunAt && settings.nextRunAt > now)) return false;
  if (!settings.nextRunAt) {
    await initializeNextRun(nextScheduledRun(settings, now));
    return false;
  }
  if (!(await claimScheduledRun(settings.nextRunAt, nextScheduledRun(settings, now)))) return false;
  try {
    await sendWarnings(await checkDomains(undefined, CONTEXT), CONTEXT);
    await recordSchedulerRun(now, null);
  } catch (error) {
    await recordSchedulerRun(now, error instanceof Error ? error.message : "Check failed.");
    throw error;
  }
  return true;
}
