"use server";

import { revalidatePath } from "next/cache";
import { failureReason, writeLog, type AuditContext } from "@/lib/audit";
import { requireActionPermission } from "@/lib/auth";
import { normalizeDomain } from "@/lib/certificate-target";
import {
  deleteInternalCertificateTarget,
  saveInternalCertificateTarget,
} from "@/lib/data/certificate-targets";
import { getTranslator } from "@/lib/i18n/server";
import type { Translator } from "@/lib/i18n/translate";
import { requestContext } from "@/lib/request-context";
import { internalTargetFormSchema } from "@/lib/schemas/certificate-allowlist";
import { actionError } from "@/lib/user-error";
import { idSchema, onField, parseInput } from "@/lib/validation";
import type { ActionResult } from "@/types/settings";

/** Validates the entire form input on the server and saves exactly one internal target. */
export async function saveCertificateTarget(input: unknown, id?: string): Promise<ActionResult> {
  return runTargetAction(async (context, t) => {
    const data = parseInput(internalTargetFormSchema, input);
    const hostname = onField("hostname", () => normalizeDomain(data.hostname));
    const targetId = id === undefined ? undefined : parseInput(idSchema, id);
    await saveInternalCertificateTarget({ ...data, hostname }, targetId);
    await writeLog({
      ...context,
      event: "internal-target.saved",
      hostname,
      message: `Internal TLS target saved (port ${data.port}).`,
    });
    return t("allowlist.saved");
  });
}

/** Revokes an internal target for future checks without deleting the monitored domain. */
export async function removeCertificateTarget(input: string): Promise<ActionResult> {
  return runTargetAction(async (context, t) => {
    await deleteInternalCertificateTarget(parseInput(idSchema, input));
    await writeLog({
      ...context,
      event: "internal-target.deleted",
      message: "Internal TLS target removed.",
    });
    return t("allowlist.removed");
  });
}

/** Shared error handling and refresh of the settings section. */
async function runTargetAction(
  action: (context: AuditContext, t: Translator) => Promise<string>,
): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    await requireActionPermission("system.manage");
    const success = await action(context, t);
    revalidatePath("/settings");
    return { success };
  } catch (error) {
    await writeLog({
      ...context,
      event: "internal-target.failed",
      level: "error",
      message: failureReason(error),
    });
    return actionError(error, t("allowlist.saveFailed"), t);
  }
}
