import ipaddr from "ipaddr.js";

/** Attempts per client within the time window; generous because a household shares one address. */
export const MAX_CLIENT_ATTEMPTS = 20;

/** Length of the time window. */
export const ATTEMPT_WINDOW_MINUTES = 5;

/** Upper limit of remembered clients so that changing addresses cannot fill the memory. */
const MAX_TRACKED_CLIENTS = 10_000;

interface AttemptWindow {
  startedAt: number;
  attempts: number;
}

/** `limitReached` reports only the first rejected attempt so that the log is not flooded. */
export type AttemptOutcome = "allowed" | "limitReached" | "blocked";

/**
 * Groups requests from the same client. IPv6 connections usually get a whole /64 network; counting
 * single addresses from it would have no effect.
 */
export function clientKey(ipAddress: string | null | undefined) {
  if (!ipAddress || !ipaddr.isValid(ipAddress)) return "unknown";
  const address = ipaddr.process(ipAddress);
  return address instanceof ipaddr.IPv6 ? address.parts.slice(0, 4).join(":") : address.toString();
}

/**
 * Counts attempts per client in memory. That is enough because exactly one web server runs; a
 * restart resets the counters, while the lock per account in the database is not affected.
 */
export function createAttemptLimiter(maxAttempts: number, windowMs: number) {
  const windows = new Map<string, AttemptWindow>();

  /** Removes expired windows and, when full, the oldest ones; the map is ordered by start time. */
  function prune(now: number) {
    for (const [client, { startedAt }] of windows) {
      if (now - startedAt < windowMs && windows.size < MAX_TRACKED_CLIENTS) return;
      windows.delete(client);
    }
  }

  return {
    /** Counts the attempt up front so that simultaneous requests cannot bypass the limit. */
    reserve(client: string, now = Date.now()): AttemptOutcome {
      let window = windows.get(client);
      if (!window || now - window.startedAt >= windowMs) {
        windows.delete(client);
        prune(now);
        window = { startedAt: now, attempts: 0 };
        windows.set(client, window);
      }
      window.attempts += 1;
      if (window.attempts <= maxAttempts) return "allowed";
      return window.attempts === maxAttempts + 1 ? "limitReached" : "blocked";
    },
    /** Takes back a successful attempt; only failed attempts should use up the limit. */
    release(client: string) {
      const window = windows.get(client);
      if (window && window.attempts > 0) window.attempts -= 1;
    },
  };
}
