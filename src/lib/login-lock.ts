/** Unsuccessful sign-in attempts an account may make before it is locked. */
export const MAX_LOGIN_ATTEMPTS = 3;

/**
 * Duration of the lock. It expires on its own so that nobody can permanently lock out someone
 * else's account, including that of the only administrator, by deliberately entering wrong
 * passwords. Administrators can unlock earlier.
 */
export const LOGIN_LOCK_MINUTES = 15;

/**
 * End of a lock that an administrator sets by hand: far in the future so that it does not expire. A
 * fixed value instead of a separate column keeps the check `isLocked` simple; only user management
 * uses it to tell whether a lock is manual.
 */
export const MANUAL_LOCK_UNTIL = new Date("9999-12-31T23:59:59.000Z");

/** Whether an administrator set the lock by hand, so that it does not end on its own. */
export function isManualLock(lockedUntil: Date | null) {
  return lockedUntil !== null && lockedUntil.getTime() === MANUAL_LOCK_UNTIL.getTime();
}

/** End of a lock that starts at the time `now`. */
export function lockEnd(now: Date) {
  return new Date(now.getTime() + LOGIN_LOCK_MINUTES * 60_000);
}

/** Whether a lock with this end is still active at the time `now`. */
export function isLocked(lockedUntil: Date | null, now: Date): lockedUntil is Date {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}
