"use server";

import { writeLog, type AuditContext } from "@/lib/audit";
import type { Translator } from "@/lib/i18n/translate";
import { runAdminAction } from "@/lib/run-admin-action";
import type { AuthUser } from "@/types/auth";
import {
  changeManagedUserEmail,
  changeUserAccess,
  createUser,
  deleteManagedUser,
  lockManagedUser,
  setManagedUserPassword,
  unlockUser,
} from "@/lib/users";
import type { ActionResult } from "@/types/settings";

/** Creates a user; administrators only. */
export async function createUserAccount(input: unknown): Promise<ActionResult> {
  return runUserAction("users.create.failed", async (context, t, admin) => {
    const user = await createUser(input);
    await writeLog({
      ...context,
      event: "user.created",
      message: `User created: ${user.username} (role ${user.role}, group ${user.groupName ?? "-"}) by ${admin.username}`,
    });
    return t("users.created", { name: user.username });
  });
}

/** Changes a user's role and group; administrators only. */
export async function updateUserAccess(input: unknown): Promise<ActionResult> {
  return runUserAction("users.access.failed", async (context, t, admin) => {
    const user = await changeUserAccess(input);
    await writeLog({
      ...context,
      event: "user.access.changed",
      message: `Role and group changed: ${user.username} (role ${user.role}, group ${user.groupName ?? "-"}) by ${admin.username}`,
    });
    return t("users.accessSaved", { name: user.username });
  });
}

/** Changes another user's email address; administrators only. */
export async function changeUserEmail(input: unknown): Promise<ActionResult> {
  return runUserAction("users.email.failed", async (context, t, admin) => {
    const user = await changeManagedUserEmail(admin, input);
    await writeLog({
      ...context,
      event: "user.email.changed",
      message: `Email address changed: ${user.username} by ${admin.username}`,
    });
    return t("users.emailSaved", { name: user.username });
  });
}

/** Sets another user's password and ends their sessions; administrators only. */
export async function setUserPassword(input: unknown): Promise<ActionResult> {
  return runUserAction("users.password.failed", async (context, t, admin) => {
    const user = await setManagedUserPassword(admin, input);
    await writeLog({
      ...context,
      event: "user.password.set",
      message: `Password set, sessions ended: ${user.username} by ${admin.username}`,
    });
    return t("users.passwordSaved", { name: user.username });
  });
}

/** Deletes another user; administrators only. */
export async function deleteUserAccount(input: unknown): Promise<ActionResult> {
  return runUserAction("users.delete.failed", async (context, t, admin) => {
    const user = await deleteManagedUser(admin, input);
    await writeLog({
      ...context,
      event: "user.deleted",
      message: `User deleted: ${user.username} (role ${user.role}) by ${admin.username}`,
    });
    return t("users.deleted", { name: user.username });
  });
}

/** Locks another user permanently and ends their sessions; administrators only. */
export async function lockUserAccount(input: unknown): Promise<ActionResult> {
  return runUserAction("users.lock.failed", async (context, t, admin) => {
    const user = await lockManagedUser(admin, input);
    await writeLog({
      ...context,
      event: "user.locked",
      message: `Account locked, sessions ended: ${user.username} by ${admin.username}`,
    });
    return t("users.locked", { name: user.username });
  });
}

/** Removes the lock after failed attempts; administrators only. */
export async function unlockUserAccount(input: unknown): Promise<ActionResult> {
  return runUserAction("users.unlock.failed", async (context, t, admin) => {
    const user = await unlockUser(input);
    await writeLog({
      ...context,
      event: "user.unlocked",
      message: `Account unlocked: ${user.username} by ${admin.username}`,
    });
    return t("users.unlocked", { name: user.username });
  });
}

/** Permission check, error logging and page refresh for user management. */
function runUserAction(
  failureEvent: string,
  action: (context: AuditContext, t: Translator, admin: AuthUser) => Promise<string>,
): Promise<ActionResult> {
  return runAdminAction(
    { failureEvent, failureMessageKey: "users.saveFailed", revalidate: ["/users"] },
    action,
  );
}
