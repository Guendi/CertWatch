import { db } from "../db";
import { isManualLock } from "../login-lock";
import { inTransaction } from "./client";

/** Time of a user's last request; `null` if there has not been one yet. */
export async function lastResetRequestAt(userId: string) {
  const latest = await db.passwordResetToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return latest?.createdAt ?? null;
}

/**
 * Stores the only valid token of a user. Earlier links of the same user and expired tokens of
 * others are removed so that the table does not grow without limit.
 */
export function replaceResetToken(userId: string, tokenHash: string, expiresAt: Date, now: Date) {
  return inTransaction(async (tx) => {
    await tx.passwordResetToken.deleteMany({
      where: { OR: [{ userId }, { expiresAt: { lte: now } }] },
    });
    await tx.passwordResetToken.create({ data: { userId, tokenHash, expiresAt } });
  });
}

/** Whether the token exists and has not expired yet; does not consume it. */
export async function isResetTokenValid(tokenHash: string, now: Date) {
  const found = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { expiresAt: true },
  });
  return !!found && found.expiresAt.getTime() > now.getTime();
}

/**
 * Consumes the token and sets the password, all in one transaction. Redeeming the token is the
 * first step and succeeds only once: two simultaneous requests with the same link cannot both set
 * the password. All sessions of the user end, all other links become invalid, and a lock after
 * failed attempts is lifted, but not a manual one set by an administrator. Returns `null` if the
 * token is unknown, expired or already used.
 */
export function consumeResetToken(tokenHash: string, now: Date, passwordHash: string) {
  return inTransaction(async (tx) => {
    const token = await tx.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { userId: true, user: { select: { username: true, lockedUntil: true } } },
    });
    if (!token) return null;
    const claimed = await tx.passwordResetToken.deleteMany({
      where: { tokenHash, expiresAt: { gt: now } },
    });
    if (claimed.count !== 1) return null;
    const { userId, user } = token;
    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        ...(isManualLock(user.lockedUntil) ? {} : { failedLoginCount: 0, lockedUntil: null }),
      },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    return { username: user.username };
  });
}
