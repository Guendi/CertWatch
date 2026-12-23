"use server";

import { revalidatePath } from "next/cache";
import { writeLog } from "@/lib/audit";
import { requireActionPermission } from "@/lib/auth";
import { deleteLogEntries } from "@/lib/data/audit-log";
import { upsertSettings } from "@/lib/data/settings";
import { getTranslator } from "@/lib/i18n/server";
import { requestContext } from "@/lib/request-context";
import { retentionFormSchema } from "@/lib/schemas/logs";
import { actionError } from "@/lib/user-error";
import { formValues, idSchema, parseInput } from "@/lib/validation";
import type { ActionResult } from "@/types/settings";

/** Saves the retention period; the worker deletes older entries during its next cleanup. */
export async function saveLogRetention(form: FormData): Promise<ActionResult> {
  const t = await getTranslator();
  if (!(form instanceof FormData)) return { error: t("logs.retentionInvalid") };
  try {
    await requireActionPermission("logs.delete");
    const { days } = parseInput(retentionFormSchema, formValues(form));
    await upsertSettings({ logRetentionDays: days });
    await writeLog({
      ...(await requestContext()),
      event: "logs.retention.changed",
      message: `Log retention changed: ${days === 0 ? "unlimited" : `${days} days`}.`,
    });
    revalidatePath("/logs");
    return { success: t("logs.retentionSaved") };
  } catch (error) {
    return actionError(error, t("logs.retentionSaveFailed"), t);
  }
}

/**
 * Deletes a single entry or, without an ID, explicitly all log entries. The deletion itself is
 * logged afterwards so that nobody can remove traces unnoticed.
 */
export async function deleteLogs(id?: string): Promise<ActionResult> {
  const t = await getTranslator();
  const parsed = idSchema.optional().safeParse(id);
  if (!parsed.success) return { error: t("logs.invalidEntry") };
  try {
    await requireActionPermission("logs.delete");
    const count = await deleteLogEntries(parsed.data);
    if (count > 0)
      await writeLog({
        ...(await requestContext()),
        event: "logs.deleted",
        message: parsed.data ? "Single log entry deleted." : `All logs deleted: ${count} entries.`,
      });
    return { success: t("logs.deleted", { count }) };
  } catch {
    return { error: t("logs.deleteFailed") };
  }
}
