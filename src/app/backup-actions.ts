"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { failureReason, writeLog } from "@/lib/audit";
import { canDecryptBackupSecrets, parseBackup, restoreBackup } from "@/lib/backup";
import { requireActionPermission } from "@/lib/auth";
import { BACKUP_TOO_LARGE_KEY, exceedsBackupLimit } from "@/lib/backup-limits";
import { getTranslator } from "@/lib/i18n/server";
import { requestContext } from "@/lib/request-context";
import { hasPermission } from "@/lib/roles";

/** The backup arrives as a file rather than text because text grows considerably in transit. */
const fileSchema = z.instanceof(File);

/** Parameters of `importBackup`: the file and the "without credentials" confirmation. */
const importArgsSchema = z.tuple([fileSchema, z.boolean()]);

/** Checks a backup before the import so that the dialog can point out unreadable credentials. */
export async function inspectBackup(file: File) {
  const t = await getTranslator();
  if (!fileSchema.safeParse(file).success) return { error: t("backup.invalidFormat") };
  try {
    const user = await requireActionPermission("system.manage");
    if (exceedsBackupLimit(file)) return { error: t(BACKUP_TOO_LARGE_KEY) };
    const backup = parseBackup(await file.text());
    // Without permission for the mail server, credentials are never imported; no notice needed.
    return {
      secretsReadable: !hasPermission(user, "mail.server") || canDecryptBackupSecrets(backup),
    };
  } catch (error) {
    // Invalid files no longer reach importBackup, so the attempt is logged here.
    await writeLog({
      ...(await requestContext()),
      level: "error",
      event: "backup.import.failed",
      message: `Invalid backup: ${failureReason(error)}`,
    });
    return { error: t("backup.invalid", { reason: failureReason(error, t) }) };
  }
}

/** Validates and imports a backup; existing domains and settings are replaced. */
export async function importBackup(file: File, ignoreUnreadablePassword = false) {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  // parseBackup checks the content itself in detail; here only the parameter types matter.
  if (!importArgsSchema.safeParse([file, ignoreUnreadablePassword]).success)
    return { error: t("backup.invalidFormat") };
  try {
    const user = await requireActionPermission("system.manage");
    const preserveMailServer = !hasPermission(user, "mail.server");
    if (exceedsBackupLimit(file)) return { error: t(BACKUP_TOO_LARGE_KEY) };
    const backup = parseBackup(await file.text());
    if (!preserveMailServer && !canDecryptBackupSecrets(backup) && !ignoreUnreadablePassword) {
      return {
        requiresPasswordConfirmation: true as const,
        error: t("backup.secretsMismatch"),
      };
    }
    await restoreBackup(backup, {
      preserveSecrets: ignoreUnreadablePassword,
      preserveMailServer,
    });
    await writeLog({
      ...context,
      event: "backup.imported",
      message: `Backup with ${backup.domains.length} domains imported${preserveMailServer ? "; mail server not imported" : ignoreUnreadablePassword ? "; credentials not imported" : ""}.`,
    });
    revalidatePath("/", "layout");
    const imported = t("backup.imported", { count: backup.domains.length });
    if (preserveMailServer) return { success: `${imported} ${t("backup.mailServerKept")}` };
    return {
      success: ignoreUnreadablePassword ? `${imported} ${t("backup.secretsKept")}` : imported,
    };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "backup.import.failed",
      message: failureReason(error),
    });
    return { error: t("backup.importFailed", { reason: failureReason(error, t) }) };
  }
}
