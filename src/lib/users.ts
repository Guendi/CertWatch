import type { AuthUser, ManagedUser } from "../types/auth";
import {
  clearLoginFailures,
  countUsers,
  deleteUser,
  findUserWithPasswordHash,
  insertFirstUser,
  insertUser,
  lockUserUntil,
  reserveLoginAttempt,
  updateUserAccess,
  updateUserEmail,
  updateUserPasswordHash,
  type UserRecord,
} from "./data/users";
import { deleteUserSessions } from "./data/sessions";
import { AppError } from "./i18n/app-error";
import {
  isLocked,
  isManualLock,
  lockEnd,
  LOGIN_LOCK_MINUTES,
  MANUAL_LOCK_UNTIL,
  MAX_LOGIN_ATTEMPTS,
} from "./login-lock";
import { hashPassword, verifyPassword } from "./password";
import { parsePermissions } from "./roles";
import {
  adminChangeEmailSchema,
  adminSetPasswordSchema,
  changeEmailSchema,
  changePasswordSchema,
  createUserSchema,
  setupSchema,
  updateUserAccessSchema,
  userIdSchema,
} from "./schemas/auth";
import { discardSetupCode, isSetupCode } from "./setup-code";
import { createDeviceToken, reserveDeviceAttempt } from "./trusted-device";
import { parseInput } from "./validation";

/**
 * Hash for unknown sign-in names so that the response time does not reveal whether an account
 * exists.
 */
let unknownUserHash: Promise<string> | undefined;

/** Stored user as `AuthUser`; without password hash and with the parsed permission list. */
export function toAuthUser(
  user: Pick<
    UserRecord,
    "id" | "username" | "email" | "role" | "groupId" | "groupName" | "permissions" | "avatarVersion"
  >,
): AuthUser {
  const { id, username, email, role, groupId, groupName, permissions, avatarVersion } = user;
  return {
    id,
    username,
    email,
    role,
    groupId,
    groupName,
    permissions: parsePermissions(permissions),
    avatarVersion,
  };
}

/** Administrators do not belong to a group, everyone else to the selected one. */
function groupForRole(role: string, groupId: string) {
  return role === "admin" ? null : groupId;
}

/** Creates a user. The interface checks with the same schema, the server decides. */
export async function createUser(input: unknown) {
  const { username, email, password, role, groupId } = parseInput(createUserSchema, input);
  return toAuthUser(
    await insertUser({
      username,
      email,
      role,
      groupId: groupForRole(role, groupId),
      passwordHash: await hashPassword(password),
    }),
  );
}

/**
 * Creates the first administrator during the initial setup, using the code from the server log.
 * Both are checked before the expensive password computation; the check on insert remains the
 * binding one.
 */
export async function createFirstAdmin(input: unknown) {
  const { setupCode, username, email, password } = parseInput(setupSchema, input);
  if ((await countUsers()) > 0) throw new AppError("setup.alreadyDone");
  if (!isSetupCode(setupCode)) throw new AppError("setup.codeWrong", undefined, "setupCode");
  const admin = await insertFirstUser({
    username,
    email,
    role: "admin",
    groupId: null,
    passwordHash: await hashPassword(password),
  });
  discardSetupCode();
  return toAuthUser(admin);
}

/** Changes role and group of a user. */
export async function changeUserAccess(input: unknown) {
  const { id, role, groupId } = parseInput(updateUserAccessSchema, input);
  return toAuthUser(await updateUserAccess(id, role, groupForRole(role, groupId)));
}

/**
 * Confirms the current password for changes to one's own account. The check works like a sign-in
 * and counts failed attempts so that a stolen session cannot guess the password here without limit.
 * A wrong password appears on the field; the message openly says that the account is locked because
 * the user is signed in and owns the account.
 */
async function confirmCurrentPassword(user: AuthUser, password: string) {
  try {
    await verifyCredentials(user.username, password);
  } catch (error) {
    if (error instanceof AppError && error.key === "auth.invalidCredentials")
      throw new AppError("account.currentPasswordWrong", undefined, "currentPassword");
    throw error;
  }
}

/** Changes the email address of the signed-in user after confirmation with the password. */
export async function changeOwnEmail(user: AuthUser, input: unknown) {
  const { email, currentPassword } = parseInput(changeEmailSchema, input);
  await confirmCurrentPassword(user, currentPassword);
  return toAuthUser(await updateUserEmail(user.id, email));
}

/** Sets a new password for the signed-in user after confirmation with the old one. */
export async function changeOwnPassword(user: AuthUser, input: unknown) {
  const { currentPassword, password } = parseInput(changePasswordSchema, input);
  await confirmCurrentPassword(user, currentPassword);
  await updateUserPasswordHash(user.id, await hashPassword(password));
}

/** User for the management view; an expired lock counts as lifted. */
export function toManagedUser(user: UserRecord, now: Date): ManagedUser {
  const lockedUntil = isLocked(user.lockedUntil, now) ? user.lockedUntil.toISOString() : null;
  return { ...toAuthUser(user), lockedUntil, lockedManually: isManualLock(user.lockedUntil) };
}

/** Lifts the lock of an account and resets the counter of failed attempts. */
export async function unlockUser(input: unknown) {
  const { id } = parseInput(userIdSchema, input);
  return toAuthUser(await clearLoginFailures(id));
}

/**
 * Users change their own account only under "My account": there the current password confirms the
 * owner. Through user management, a stolen session could otherwise take over the account without a
 * password.
 */
function assertOtherUser(
  admin: AuthUser,
  id: string,
  key: "users.ownAccount" | "users.cannotDeleteSelf" | "users.cannotLockSelf",
) {
  if (admin.id === id) throw new AppError(key);
}

/** Changes the email address of another user; for administrators. */
export async function changeManagedUserEmail(admin: AuthUser, input: unknown) {
  const { id, email } = parseInput(adminChangeEmailSchema, input);
  assertOtherUser(admin, id, "users.ownAccount");
  return toAuthUser(await updateUserEmail(id, email));
}

/** Sets the password of another user and ends their sessions; for administrators. */
export async function setManagedUserPassword(admin: AuthUser, input: unknown) {
  const { id, password } = parseInput(adminSetPasswordSchema, input);
  assertOtherUser(admin, id, "users.ownAccount");
  const user = await updateUserPasswordHash(id, await hashPassword(password));
  await deleteUserSessions(id);
  return toAuthUser(user);
}

/**
 * Locks another user permanently until an administrator unlocks them, and ends their sessions: the
 * lock only prevents signing in, existing sessions would otherwise continue.
 */
export async function lockManagedUser(admin: AuthUser, input: unknown) {
  const { id } = parseInput(userIdSchema, input);
  assertOtherUser(admin, id, "users.cannotLockSelf");
  const user = await lockUserUntil(id, MANUAL_LOCK_UNTIL);
  await deleteUserSessions(id);
  return toAuthUser(user);
}

/** Deletes another user with their sessions; for administrators. */
export async function deleteManagedUser(admin: AuthUser, input: unknown) {
  const { id } = parseInput(userIdSchema, input);
  assertOtherUser(admin, id, "users.cannotDeleteSelf");
  return toAuthUser(await deleteUser(id));
}

/**
 * Checks username or email address and password. An unknown account and a wrong password result in
 * the same message without a field so that nobody learns which accounts exist.
 *
 * Every attempt is counted before the password check; failed attempt number
 * {@link MAX_LOGIN_ATTEMPTS} in a row locks the account. A locked account is rejected even with the
 * correct password. Errors of an existing account carry the parameter `name` so that the log can
 * name the account. `auth.accountLocked` and `auth.accountLockedNow` are intended only for the log:
 * the interface shows the same message as for a wrong password, otherwise an account could be found
 * by trying.
 *
 * A device that has signed in before is subject to its own limit (`trusted-device.ts`) instead of
 * the lock of the account; a manual lock applies there as well.
 */
export async function verifyCredentials(
  identifier: string,
  password: string,
  now = new Date(),
  deviceToken?: string,
) {
  const user = await findUserWithPasswordHash(identifier);
  const attempt = user ? await reserveAttempt(user, now, deviceToken) : null;
  unknownUserHash ??= hashPassword(crypto.randomUUID());
  // The hash is computed even for locked or unknown accounts to keep the response time the same.
  const hash = user && attempt ? user.passwordHash : await unknownUserHash;
  const valid = await verifyPassword(password, hash);
  if (!user) throw new AppError("auth.invalidCredentials");
  const name = user.username;
  if (!attempt) throw new AppError("auth.accountLocked", { name });
  if (!valid) {
    if (attempt.exhausted)
      throw new AppError("auth.accountLockedNow", {
        name,
        attempts: MAX_LOGIN_ATTEMPTS,
        minutes: LOGIN_LOCK_MINUTES,
      });
    throw new AppError("auth.invalidCredentials", { name });
  }
  await clearLoginFailures(user.id);
  return toAuthUser(user);
}

/** Counts the attempt for the trusted device or otherwise for the account; `null` means locked. */
async function reserveAttempt(
  user: UserRecord & { passwordHash: string },
  now: Date,
  deviceToken?: string,
) {
  if (!isManualLock(user.lockedUntil) && reserveDeviceAttempt(deviceToken, user, now.getTime()))
    return { exhausted: false };
  return reserveLoginAttempt(user.id, now, MAX_LOGIN_ATTEMPTS, lockEnd(now));
}

/** Cookie value by which the device of the signed-in user is recognized later. */
export async function issueDeviceToken(username: string) {
  const user = await findUserWithPasswordHash(username);
  return user && createDeviceToken(user);
}
