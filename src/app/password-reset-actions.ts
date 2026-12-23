"use server";

import { after } from "next/server";
import { ATTEMPT_WINDOW_MINUTES } from "@/lib/attempt-limit";
import { failureReason, writeLog, type AuditContext } from "@/lib/audit";
import { AppError } from "@/lib/i18n/app-error";
import { getTranslator } from "@/lib/i18n/server";
import {
  createResetRequest,
  isPasswordResetAvailable,
  RESET_TOKEN_MINUTES,
  resetPasswordWithToken,
  sendResetMail,
  type ResetRequest,
} from "@/lib/password-reset";
import { isAttemptBlocked, releaseAttempt } from "@/lib/public-attempts";
import { requestContext } from "@/lib/request-context";
import { actionError } from "@/lib/user-error";
import type { ActionResult } from "@/types/settings";

/**
 * Requests a reset link. The response is the same for known and unknown accounts, and the email is
 * sent only after the response: neither text nor timing reveals which accounts exist. The action is
 * public because the user does not know their password.
 */
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  if (await isAttemptBlocked(context))
    return { error: t("auth.tooManyAttempts", { minutes: ATTEMPT_WINDOW_MINUTES }) };
  try {
    if (!(await isPasswordResetAvailable())) throw new AppError("passwordReset.unavailable");
    const request = await createResetRequest(input);
    if (request) after(() => deliverResetMail(context, request));
    return { success: t("passwordReset.requested", { minutes: RESET_TOKEN_MINUTES }) };
  } catch (error) {
    if (!(error instanceof AppError))
      await writeLog({
        ...context,
        level: "error",
        event: "password.reset.failed",
        message: failureReason(error),
      });
    return actionError(error, t("passwordReset.requestFailed"), t);
  }
}

/** Sets a new password using the link from the email; the link is used up afterwards. */
export async function resetPassword(input: unknown): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  if (await isAttemptBlocked(context))
    return { error: t("auth.tooManyAttempts", { minutes: ATTEMPT_WINDOW_MINUTES }) };
  try {
    const { username } = await resetPasswordWithToken(input);
    releaseAttempt(context);
    await writeLog({
      ...context,
      username,
      event: "password.reset.done",
      message: `Password reset via link, sessions ended: ${username}`,
    });
    return { success: t("passwordReset.done") };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "password.reset.failed",
      message: failureReason(error),
    });
    return actionError(error, t("passwordReset.resetFailed"), t);
  }
}

/** Sends the email after the response and logs success and errors without mentioning the link. */
async function deliverResetMail(context: AuditContext, request: ResetRequest) {
  const { username } = request;
  try {
    await sendResetMail(request);
    await writeLog({
      ...context,
      username,
      event: "password.reset.mailed",
      message: `Password reset link sent: ${username}`,
    });
  } catch (error) {
    await writeLog({
      ...context,
      username,
      level: "error",
      event: "password.reset.mail.failed",
      message: `Link for ${username} could not be sent: ${failureReason(error)}`,
    });
  }
}
