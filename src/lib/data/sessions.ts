import { db } from "../db";
import { toUserRecord } from "./users";

/** Stores a new session; the cookie token itself is never stored, only its hash. */
export function insertSession(userId: string, tokenHash: string, expiresAt: Date) {
  return db.session.create({ data: { userId, tokenHash, expiresAt } });
}

/**
 * Session with its user (without password hash) and the current permissions of the user's group;
 * the caller checks for expired sessions. The group is read on every request so that changed
 * permissions apply immediately.
 */
export async function findSessionWithUser(tokenHash: string) {
  const session = await db.session.findUnique({
    where: { tokenHash },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          lockedUntil: true,
          group: { select: { id: true, name: true, permissions: true } },
          avatar: { select: { updatedAt: true } },
        },
      },
    },
  });
  return session && { expiresAt: session.expiresAt, user: toUserRecord(session.user) };
}

/** Ends a session; a session that is already gone is not an error. */
export function deleteSession(tokenHash: string) {
  return db.session.deleteMany({ where: { tokenHash } });
}

/** Ends all sessions of a user except the given one, e.g. after a password change. */
export function deleteOtherSessions(userId: string, keepTokenHash: string) {
  return db.session.deleteMany({ where: { userId, tokenHash: { not: keepTokenHash } } });
}

/** Ends all sessions of a user, e.g. when an administrator sets their password. */
export function deleteUserSessions(userId: string) {
  return db.session.deleteMany({ where: { userId } });
}

/** Removes expired sessions so that the table does not grow without limit. */
export function deleteExpiredSessions(now = new Date()) {
  return db.session.deleteMany({ where: { expiresAt: { lte: now } } });
}
