/** Interval at which the worker writes its heartbeat to the database. */
export const HEARTBEAT_INTERVAL_MS = 10_000;

/** An older heartbeat counts as a failure of the worker. */
export const WORKER_TIMEOUT_MS = 90_000;

/** Checks whether the last heartbeat is more recent than the failure limit. */
export function isHeartbeatFresh(heartbeat: Date | null | undefined, now = Date.now()) {
  return !!heartbeat && now - heartbeat.getTime() < WORKER_TIMEOUT_MS;
}
