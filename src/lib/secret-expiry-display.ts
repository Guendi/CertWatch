import { daysUntil, formatUtcDay } from "./date-format";
import type { Translator } from "./i18n/translate";
import { SECRET_REMINDER_DAYS } from "./mail-providers";

/** Display of the remaining lifetime of a client secret on the mail page. */
export interface SecretExpiryView {
  /** Sentence with expiry date and remaining days, or a note that it has expired. */
  message: string;
  /** Within the reminder period or already expired: highlight the notice. */
  urgent: boolean;
}

/**
 * Describes the expiry of the Microsoft client secret. `expiresAt` is a calendar day (YYYY-MM-DD)
 * as provided by the date field; it applies from UTC midnight.
 */
export function describeSecretExpiry(
  expiresAt: string,
  t: Translator,
  now = Date.now(),
): SecretExpiryView {
  const expiry = new Date(`${expiresAt}T00:00:00Z`);
  const days = daysUntil(expiry, now);
  const date = formatUtcDay(expiry, t.intlLocale);
  const message =
    days < 0
      ? t("secretExpiry.expired", { date })
      : t("secretExpiry.remaining", { date, count: days });
  return { message, urgent: days <= SECRET_REMINDER_DAYS };
}
