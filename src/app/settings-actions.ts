"use server";

import { writeLog, failureReason } from "@/lib/audit";
import { requestContext } from "@/lib/request-context";
import { requireActionPermission } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { loadStoredSettings, upsertSettings, type SettingsInput } from "@/lib/data/settings";
import { getTranslator } from "@/lib/i18n/server";
import type { Translator } from "@/lib/i18n/translate";
import { sendReport } from "@/lib/mail-report";
import { AppError } from "@/lib/i18n/app-error";
import { settingsSectionSchema } from "@/lib/schemas/settings";
import {
  parseMailNotificationSettings,
  parseMailSettings,
  parseScheduleSettings,
} from "@/lib/settings-validation";
import { localizeError } from "@/lib/user-error";
import { hasPermission } from "@/lib/roles";
import type { AuthUser } from "@/types/auth";
import type { ActionResult, SettingsSection } from "@/types/settings";
import { encryptMailSecrets } from "@/lib/mail-secrets";

/** Validates only the selected section and saves no fields of the other page. */
export async function saveSettings(
  section: SettingsSection,
  form: FormData,
): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  if (!settingsSectionSchema.safeParse(section).success || !(form instanceof FormData))
    return { error: t("settings.unknownSection") };
  try {
    const user = await requireActionPermission(
      section === "mail" ? "mail.configure" : "scheduler.edit",
    );
    const result = await persistSettings(
      section === "mail" ? await mailUpdate(form, user) : parseScheduleSettings(form),
      t,
    );
    await writeLog({
      ...context,
      event: "settings.saved",
      message: `${section === "mail" ? "Email" : "Scheduler"} settings saved.`,
    });
    return result;
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "settings.failed",
      message: failureReason(error),
    });
    // Field errors appear right at the field and need no introductory sentence.
    if (error instanceof AppError && error.field)
      return { error: t(error.key, error.params), field: error.field };
    return { error: t("settings.saveFailed", { reason: failureReason(error, t) }) };
  }
}

/** Mail fields the user may change; only administrators save the mail server. */
async function mailUpdate(form: FormData, user: AuthUser): Promise<SettingsInput> {
  return hasPermission(user, "mail.server")
    ? encryptMailSecrets(parseMailSettings(form, await loadStoredSettings()))
    : parseMailNotificationSettings(form);
}

/** Saves the singleton and invalidates both settings pages. */
async function persistSettings(data: SettingsInput, t: Translator) {
  await upsertSettings(data);
  revalidatePath("/mail");
  revalidatePath("/scheduler");
  return { success: t("settings.saved") };
}

/** Sends the saved report and returns safe, visible feedback on the delivery. */
export async function emailReport() {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    await requireActionPermission("mail.configure");
    const recipient = await sendReport();
    await writeLog({
      ...context,
      event: "mail.report.sent",
      message: "Email report accepted by the mail provider.",
    });
    return { success: t("report.sent", { recipient }) };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "mail.report.failed",
      message: failureReason(error),
    });
    return { error: localizeError(error, t("report.failed"), t) };
  }
}
