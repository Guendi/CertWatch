"use server";

import { revalidatePath } from "next/cache";
import { failureReason, writeLog, type AuditContext } from "@/lib/audit";
import { endOtherSessions, requireActionPermission } from "@/lib/auth";
import { getTranslator } from "@/lib/i18n/server";
import type { Translator } from "@/lib/i18n/translate";
import { changeOwnAvatar, removeOwnAvatar } from "@/lib/avatar";
import { requestContext } from "@/lib/request-context";
import { actionError } from "@/lib/user-error";
import { changeOwnEmail, changeOwnPassword } from "@/lib/users";
import type { AuthUser } from "@/types/auth";
import type { ActionResult } from "@/types/settings";

/** Changes the signed-in user's email address after confirmation with the password. */
export async function changeEmail(input: unknown): Promise<ActionResult> {
  return runAccountAction("account.email.failed", async (context, t, user) => {
    await changeOwnEmail(user, input);
    await writeLog({
      ...context,
      event: "account.email.changed",
      message: `Email address changed: ${user.username}`,
    });
    return t("account.emailSaved");
  });
}

/** Changes the signed-in user's password and ends their other sessions. */
export async function changePassword(input: unknown): Promise<ActionResult> {
  return runAccountAction("account.password.failed", async (context, t, user) => {
    await changeOwnPassword(user, input);
    await endOtherSessions(user.id);
    await writeLog({
      ...context,
      event: "account.password.changed",
      message: `Password changed: ${user.username}`,
    });
    return t("account.passwordSaved");
  });
}

/** Saves the signed-in user's profile picture. */
export async function changeAvatar(input: unknown): Promise<ActionResult> {
  return runAccountAction("account.avatar.failed", async (context, t, user) => {
    await changeOwnAvatar(user, input);
    await writeLog({
      ...context,
      event: "account.avatar.changed",
      message: `Profile picture changed: ${user.username}`,
    });
    return t("account.avatarSaved");
  });
}

/** Removes the signed-in user's profile picture. */
export async function removeAvatar(): Promise<ActionResult> {
  return runAccountAction("account.avatar.failed", async (context, t, user) => {
    await removeOwnAvatar(user);
    await writeLog({
      ...context,
      event: "account.avatar.removed",
      message: `Profile picture removed: ${user.username}`,
    });
    return t("account.avatarRemoved");
  });
}

/**
 * Shared sign-in check, error logging and page refresh for "My account". Every signed-in user may
 * change their own account but never someone else's: the actions take no user ID and always work
 * with the session.
 */
async function runAccountAction(
  failureEvent: string,
  action: (context: AuditContext, t: Translator, user: AuthUser) => Promise<string>,
): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    const user = await requireActionPermission();
    const success = await action(context, t, user);
    revalidatePath("/account");
    return { success };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: failureEvent,
      message: failureReason(error),
    });
    return actionError(error, t("account.saveFailed"), t);
  }
}
