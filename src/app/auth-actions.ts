"use server";

import { redirect } from "next/navigation";
import { ATTEMPT_WINDOW_MINUTES } from "@/lib/attempt-limit";
import { failureReason, writeLog, type AuditContext } from "@/lib/audit";
import { deviceToken, endSession, getCurrentUser, rememberDevice, startSession } from "@/lib/auth";
import { AppError } from "@/lib/i18n/app-error";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { getTranslator } from "@/lib/i18n/server";
import { isAttemptBlocked, releaseAttempt } from "@/lib/public-attempts";
import { requestContext } from "@/lib/request-context";
import { loginSchema } from "@/lib/schemas/auth";
import { actionError } from "@/lib/user-error";
import { createFirstAdmin, verifyCredentials } from "@/lib/users";
import { parseInput } from "@/lib/validation";
import type { ActionResult } from "@/types/settings";

/** Signs a user in and redirects to the start page; errors appear on the form. */
export async function login(input: unknown): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  if (await isAttemptBlocked(context))
    return { error: t("auth.tooManyAttempts", { minutes: ATTEMPT_WINDOW_MINUTES }) };
  try {
    const { identifier, password } = parseInput(loginSchema, input);
    const user = await verifyCredentials(identifier, password, new Date(), await deviceToken());
    releaseAttempt(context);
    await startSession(user.id);
    await rememberDevice(user.username);
    await writeLog({
      ...context,
      username: user.username,
      event: "auth.login",
      message: `Signed in: ${user.username}`,
    });
  } catch (error) {
    await writeLog(failedLoginEntry(context, error));
    return actionError(withoutAccountDetails(error), t("auth.loginFailed"), t);
  }
  redirect("/");
}

/** Sign-in errors that concern an existing account and may name it in the log. */
const ACCOUNT_ERROR_KEYS: MessageKey[] = [
  "auth.invalidCredentials",
  "auth.accountLocked",
  "auth.accountLockedNow",
];

/** Account name from a sign-in error; empty if the account is unknown. */
function accountNameOf(error: unknown) {
  const name = error instanceof AppError ? error.params?.name : undefined;
  return typeof name === "string" ? name : undefined;
}

/**
 * Log entry for a rejected sign-in. It names the account only if it exists, and never the
 * identifier that was entered: it could be a password typed into the wrong field. The lock itself
 * gets its own event.
 */
function failedLoginEntry(context: AuditContext, error: unknown) {
  const username = accountNameOf(error) ?? null;
  const locked = error instanceof AppError && error.key === "auth.accountLockedNow";
  const reason = failureReason(error);
  return {
    ...context,
    username,
    level: "error" as const,
    event: locked ? "auth.locked" : "auth.login.failed",
    message: locked ? reason : `Sign-in failed${username ? ` for ${username}` : ""}: ${reason}`,
  };
}

/**
 * The interface always shows the same message: otherwise it would reveal which accounts exist and
 * which are locked.
 */
function withoutAccountDetails(error: unknown) {
  return error instanceof AppError && ACCOUNT_ERROR_KEYS.includes(error.key)
    ? new AppError("auth.invalidCredentials")
    : error;
}

/** Creates the first administrator during initial setup and signs them in. */
export async function registerFirstAdmin(input: unknown): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  if (await isAttemptBlocked(context))
    return { error: t("auth.tooManyAttempts", { minutes: ATTEMPT_WINDOW_MINUTES }) };
  try {
    const user = await createFirstAdmin(input);
    await startSession(user.id);
    await writeLog({
      ...context,
      username: user.username,
      event: "setup.completed",
      message: `Initial setup completed: administrator ${user.username} created.`,
    });
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "setup.failed",
      message: failureReason(error),
    });
    return actionError(error, t("setup.failed"), t);
  }
  redirect("/");
}

/** Ends the session and redirects to the sign-in page. */
export async function logout() {
  const [context, user] = await Promise.all([requestContext(), getCurrentUser()]);
  await endSession();
  if (user)
    await writeLog({ ...context, event: "auth.logout", message: `Signed out: ${user.username}` });
  redirect("/login");
}
