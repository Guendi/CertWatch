import { revalidatePath } from "next/cache";
import type { AuthUser } from "@/types/auth";
import type { ActionResult } from "@/types/settings";
import { failureReason, writeLog, type AuditContext } from "./audit";
import { requireActionPermission } from "./auth";
import { getTranslator } from "./i18n/server";
import type { MessageKey } from "./i18n/messages/en";
import type { Translator } from "./i18n/translate";
import { requestContext } from "./request-context";
import { actionError } from "./user-error";

export interface AdminActionOptions {
  /** Event name for the log if the action fails. */
  failureEvent: string;
  /** General message for technical errors. */
  failureMessageKey: MessageKey;
  /** Pages that are reloaded after success. */
  revalidate: string[];
}

/** Success message, for created records together with their ID. */
type AdminActionOutcome = string | Pick<ActionResult, "success" | "id">;

/**
 * Shared frame of the server actions for administrators: check the permission `users.manage`, log
 * errors and return them translated, refresh the affected pages.
 */
export async function runAdminAction(
  { failureEvent, failureMessageKey, revalidate }: AdminActionOptions,
  action: (context: AuditContext, t: Translator, admin: AuthUser) => Promise<AdminActionOutcome>,
): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    const admin = await requireActionPermission("users.manage");
    const outcome = await action(context, t, admin);
    for (const path of revalidate) revalidatePath(path);
    return typeof outcome === "string" ? { success: outcome } : outcome;
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: failureEvent,
      message: failureReason(error),
    });
    return actionError(error, t(failureMessageKey), t);
  }
}
