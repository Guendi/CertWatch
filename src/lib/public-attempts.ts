import {
  ATTEMPT_WINDOW_MINUTES,
  clientKey,
  createAttemptLimiter,
  MAX_CLIENT_ATTEMPTS,
} from "./attempt-limit";
import { writeLog, type AuditContext } from "./audit";

/** Shared counter of all actions that can be reached without signing in. */
const limiter = createAttemptLimiter(MAX_CLIENT_ATTEMPTS, ATTEMPT_WINDOW_MINUTES * 60_000);

/**
 * Counts an attempt without a sign-in and reports whether the client has exceeded the limit.
 * Callers then stop before any password computation because that is deliberately expensive for the
 * server. Only the first rejection per time window is logged.
 */
export async function isAttemptBlocked(context: AuditContext) {
  const outcome = limiter.reserve(clientKey(context.ipAddress));
  if (outcome === "limitReached")
    await writeLog({
      ...context,
      level: "error",
      event: "auth.attempts.limited",
      message: `Too many attempts without signing in: more than ${MAX_CLIENT_ATTEMPTS} in ${ATTEMPT_WINDOW_MINUTES} minutes. Further attempts are rejected until this period ends.`,
    });
  return outcome !== "allowed";
}

/** Takes back the counted attempt after a success. */
export function releaseAttempt({ ipAddress }: AuditContext) {
  limiter.release(clientKey(ipAddress));
}
