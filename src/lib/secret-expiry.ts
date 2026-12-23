import type { Settings } from "../generated/prisma/client";
import { failureReason, writeLog, type AuditContext } from "./audit";
import { updateSettings } from "./data/settings";
import { sendMail } from "./mail";
import { daysUntil, formatUtcDay, MILLISECONDS_PER_DAY as DAY } from "./date-format";
import { storageTranslator, translatorFor, type Translator } from "./i18n/translate";
import { SECRET_REMINDER_DAYS } from "./mail-providers";

/** Interval at which the warning is repeated until the secret is renewed. */
export const SECRET_WARNING_REPEAT_DAYS = 7;

type SecretSettings = Pick<
  Settings,
  "mailProvider" | "mailTo" | "microsoftSecretExpiresAt" | "microsoftSecretWarnedAt"
>;

/** Whole days until expiry (rounded up); negative if already expired. */
export function daysUntilExpiry(expiresAt: Date, now = Date.now()) {
  return daysUntil(expiresAt, now);
}

/**
 * Warning due: Microsoft delivery is active, expiry is within 30 days and at least 7 days have
 * passed since the last warning. It therefore comes repeatedly, but not daily.
 */
export function secretWarningDue(settings: SecretSettings, now = Date.now()) {
  const expiresAt = settings.microsoftSecretExpiresAt;
  if (settings.mailProvider !== "microsoft-user" || !settings.mailTo || !expiresAt) return false;
  if (expiresAt.getTime() - now > SECRET_REMINDER_DAYS * DAY) return false;
  const warnedAt = settings.microsoftSecretWarnedAt;
  return !warnedAt || now - warnedAt.getTime() >= SECRET_WARNING_REPEAT_DAYS * DAY;
}

/** Time phrase in the subject and first sentence: expired, today or in some days. */
function expiryPhrase(days: number, date: string, t: Translator) {
  if (days < 0) return t("secretMail.whenExpired", { date });
  if (days === 0) return t("secretMail.whenToday");
  return t("secretMail.whenRemaining", { count: days, date });
}

/** Subject and text of the warning email; without secrets, only with the non-secret client ID. */
export function secretWarningMessage(
  settings: Pick<Settings, "microsoftClientId"> & { microsoftSecretExpiresAt: Date },
  now = Date.now(),
  t: Translator = storageTranslator,
) {
  const days = daysUntilExpiry(settings.microsoftSecretExpiresAt, now);
  const when = expiryPhrase(days, formatUtcDay(settings.microsoftSecretExpiresAt, t.intlLocale), t);
  const settingsUrl = process.env.APP_BASE_URL?.trim()
    ? new URL("/mail", process.env.APP_BASE_URL.trim()).toString()
    : t("secretMail.menuPath");
  return {
    subject: t("secretMail.subject", { when }),
    text: [
      t("secretMail.intro", { when }),
      t("secretMail.clientId", { id: settings.microsoftClientId }),
      "",
      t("secretMail.consequence"),
      "",
      t("secretMail.renew"),
      t("secretMail.step1"),
      t("secretMail.step2"),
      t("secretMail.step3", { settings: settingsUrl }),
      "",
      t("secretMail.repeat", { days: SECRET_WARNING_REPEAT_DAYS }),
    ].join("\n"),
  };
}

/**
 * Sends the warning if it is due. Errors are logged but not passed on so that the certificate check
 * itself counts as successful.
 */
export async function warnSecretExpiry(settings: Settings, context: AuditContext) {
  if (!secretWarningDue(settings) || !settings.microsoftSecretExpiresAt) return;
  try {
    const { subject, text } = secretWarningMessage(
      {
        microsoftClientId: settings.microsoftClientId,
        microsoftSecretExpiresAt: settings.microsoftSecretExpiresAt,
      },
      Date.now(),
      translatorFor(settings.mailLocale),
    );
    await sendMail(settings, subject, text);
    await updateSettings({ microsoftSecretWarnedAt: new Date() });
    await writeLog({
      ...context,
      event: "mail.secret.warning.sent",
      message: "Warning about the expiring Microsoft client secret accepted by the mail provider.",
    });
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "mail.secret.warning.failed",
      message: failureReason(error),
    });
  }
}
