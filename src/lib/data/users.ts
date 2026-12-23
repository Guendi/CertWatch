import { db } from "../db";
import { AppError } from "../i18n/app-error";
import { isLocked } from "../login-lock";
import { inTransaction } from "./client";

/** Group from which a user gets their permissions. */
const GROUP_FIELDS = { id: true, name: true, permissions: true } as const;

/** Fields of a user that the interface may see; the password hash is not one of them. */
const PUBLIC_FIELDS = {
  id: true,
  username: true,
  email: true,
  role: true,
  createdAt: true,
  lockedUntil: true,
  group: { select: GROUP_FIELDS },
  // Only the timestamp, never the image data.
  avatar: { select: { updatedAt: true } },
} as const;

/** User row with its group, as returned by Prisma. */
interface UserRow {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: Date;
  lockedUntil: Date | null;
  group: { id: string; name: string; permissions: string } | null;
  avatar: { updatedAt: Date } | null;
}

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  role: string;
  /** Group of the user; administrators have none, they may do everything. */
  groupId: string | null;
  groupName: string | null;
  /** Permissions of the group, comma-separated; `parsePermissions` turns them into the list. */
  permissions: string;
  /** Timestamp of the profile picture (ms); `null` if there is none. */
  avatarVersion: number | null;
  createdAt: Date;
  /** End of the lock after failed attempts; may already have passed. */
  lockedUntil: Date | null;
}

/** Turns the user row into the record; the permissions always come from the group. */
export function toUserRecord(row: UserRow): UserRecord {
  const { group, avatar, ...user } = row;
  return {
    ...user,
    groupId: group?.id ?? null,
    groupName: group?.name ?? null,
    permissions: group?.permissions ?? "",
    avatarVersion: avatar?.updatedAt.getTime() ?? null,
  };
}

/** Result of a counted sign-in attempt. */
export interface LoginAttempt {
  /** This was the last allowed attempt; the account is locked from now on. */
  exhausted: boolean;
}

export interface NewUserRecord {
  username: string;
  email: string;
  passwordHash: string;
  role: string;
  /** Group that provides the permissions; `null` for administrators. */
  groupId: string | null;
}

/** Number of users; zero means that the initial setup is still pending. */
export function countUsers() {
  return db.user.count();
}

/** User with password hash for the sign-in; use on the server only. */
export async function findUserWithPasswordHash(identifier: string) {
  // Usernames never contain an "@", email addresses always do: the two columns cannot overlap.
  const user = await db.user.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier }] },
    include: { group: { select: GROUP_FIELDS }, avatar: { select: { updatedAt: true } } },
  });
  return user && { ...toUserRecord(user), passwordHash: user.passwordHash };
}

/**
 * Counts a sign-in attempt before the password is checked and locks the account on the last allowed
 * attempt. Counting happens up front and in a transaction so that simultaneous requests cannot try
 * more passwords than allowed. Returns `null` while the account is locked; an expired lock restarts
 * the count.
 */
export function reserveLoginAttempt(
  id: string,
  now: Date,
  maxAttempts: number,
  lockedUntil: Date,
): Promise<LoginAttempt | null> {
  return inTransaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id },
      select: { failedLoginCount: true, lockedUntil: true },
    });
    if (!user || isLocked(user.lockedUntil, now)) return null;
    const attempts = (user.lockedUntil ? 0 : user.failedLoginCount) + 1;
    const exhausted = attempts >= maxAttempts;
    await tx.user.update({
      where: { id },
      data: { failedLoginCount: attempts, lockedUntil: exhausted ? lockedUntil : null },
    });
    return { exhausted };
  });
}

/**
 * Resets counter and lock: after a successful sign-in and when an administrator unlocks the
 * account.
 */
export async function clearLoginFailures(id: string): Promise<UserRecord> {
  try {
    return toUserRecord(
      await db.user.update({
        where: { id },
        data: { failedLoginCount: 0, lockedUntil: null },
        select: PUBLIC_FIELDS,
      }),
    );
  } catch (error) {
    if (hasErrorCode(error, "P2025")) throw new AppError("users.missing");
    throw error;
  }
}

/** Locks an account until the given time; user management uses it for the manual lock. */
export async function lockUserUntil(id: string, lockedUntil: Date): Promise<UserRecord> {
  try {
    return toUserRecord(
      await db.user.update({ where: { id }, data: { lockedUntil }, select: PUBLIC_FIELDS }),
    );
  } catch (error) {
    if (hasErrorCode(error, "P2025")) throw new AppError("users.missing");
    throw error;
  }
}

/** All users in the order they were created. */
export async function listUsers(): Promise<UserRecord[]> {
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" }, select: PUBLIC_FIELDS });
  return users.map(toUserRecord);
}

/** Whether a Prisma error has the given code, e.g. "P2025" for a missing record. */
function hasErrorCode(error: unknown, code: string): error is { code: string; meta?: unknown } {
  return !!error && typeof error === "object" && "code" in error && error.code === code;
}

/**
 * Reports identifiers already in use on their field; the database decides, even for simultaneous
 * requests.
 */
function duplicateField(error: unknown) {
  if (!hasErrorCode(error, "P2002")) return undefined;
  const target = JSON.stringify(error.meta ?? "");
  return target.includes("email") ? "email" : "username";
}

/**
 * A group that does not exist (any more) violates the foreign key; the message belongs to the field
 * "groupId".
 */
function missingGroupError(error: unknown) {
  return hasErrorCode(error, "P2003")
    ? new AppError("users.groupInvalid", undefined, "groupId")
    : undefined;
}

async function createUserRecord(
  client: Pick<typeof db, "user">,
  user: NewUserRecord,
): Promise<UserRecord> {
  try {
    return toUserRecord(await client.user.create({ data: user, select: PUBLIC_FIELDS }));
  } catch (error) {
    const field = duplicateField(error);
    if (field)
      throw new AppError(
        field === "email" ? "users.emailExists" : "users.usernameExists",
        undefined,
        field,
      );
    throw missingGroupError(error) ?? error;
  }
}

/** Creates a user; an identifier already in use is reported on the field "username" or "email". */
export function insertUser(user: NewUserRecord) {
  return createUserRecord(db, user);
}

/**
 * Invalidates open reset links in the same write: a link sent to the old address or from before the
 * new password must no longer open the account.
 */
const REVOKE_RESET_LINKS = { passwordResetTokens: { deleteMany: {} } } as const;

/** Changes the email address; an address already in use is reported on the field "email". */
export async function updateUserEmail(id: string, email: string): Promise<UserRecord> {
  try {
    return toUserRecord(
      await db.user.update({
        where: { id },
        data: { email, ...REVOKE_RESET_LINKS },
        select: PUBLIC_FIELDS,
      }),
    );
  } catch (error) {
    if (hasErrorCode(error, "P2025")) throw new AppError("users.missing");
    if (duplicateField(error)) throw new AppError("users.emailExists", undefined, "email");
    throw error;
  }
}

/** Stores a new password hash; this layer never knows the plain text password. */
export async function updateUserPasswordHash(
  id: string,
  passwordHash: string,
): Promise<UserRecord> {
  try {
    return toUserRecord(
      await db.user.update({
        where: { id },
        data: { passwordHash, ...REVOKE_RESET_LINKS },
        select: PUBLIC_FIELDS,
      }),
    );
  } catch (error) {
    if (hasErrorCode(error, "P2025")) throw new AppError("users.missing");
    throw error;
  }
}

/** Creates the first account and refuses once a user exists (initial setup). */
export function insertFirstUser(user: NewUserRecord) {
  return inTransaction(async (tx) => {
    if ((await tx.user.count()) > 0) throw new AppError("setup.alreadyDone");
    return createUserRecord(tx, user);
  });
}

/**
 * Deletes a user with their sessions and returns the user. The last administrator is kept; the
 * check runs inside the transaction so that two administrators cannot delete each other at the same
 * time. Log entries keep the name as text.
 */
export function deleteUser(id: string): Promise<UserRecord> {
  return inTransaction(async (tx) => {
    const row = await tx.user.findUnique({ where: { id }, select: PUBLIC_FIELDS });
    if (!row) throw new AppError("users.missing");
    const user = toUserRecord(row);
    if (user.role === "admin" && (await tx.user.count({ where: { role: "admin" } })) <= 1)
      throw new AppError("users.lastAdminDelete");
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.user.delete({ where: { id } });
    return user;
  });
}

/**
 * Changes role and group. The last administrator must not lose the role, otherwise nobody could
 * manage users any more. Administrators do not belong to a group.
 */
export function updateUserAccess(id: string, role: string, groupId: string | null) {
  return inTransaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id } });
    if (!user) throw new AppError("users.missing");
    if (
      user.role === "admin" &&
      role !== "admin" &&
      (await tx.user.count({ where: { role: "admin" } })) <= 1
    )
      throw new AppError("users.lastAdmin", undefined, "role");
    try {
      return toUserRecord(
        await tx.user.update({
          where: { id },
          data: { role, groupId: role === "admin" ? null : groupId },
          select: PUBLIC_FIELDS,
        }),
      );
    } catch (error) {
      throw missingGroupError(error) ?? error;
    }
  });
}
