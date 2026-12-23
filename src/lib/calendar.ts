import { formatUtcDay, MILLISECONDS_PER_DAY as DAY } from "./date-format";
import { storageTranslator, type Translator } from "./i18n/translate";
import { SECRET_REMINDER_DAYS } from "./mail-providers";

/** Data for the calendar entry; `now` makes the output reproducible in tests. */
export interface SecretReminderOptions {
  expiresAt: Date;
  clientId: string;
  /** Link to the mail page where the secret and its expiry date are renewed. */
  settingsUrl: string;
  now?: Date;
  /** Language of the entry; defaults to the default language. */
  t?: Translator;
}

/** Escapes text according to RFC 5545 (backslash, semicolon, comma, line break). */
function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Folds lines to at most 75 bytes without splitting UTF-8 characters (RFC 5545, 3.1). */
function foldLine(line: string) {
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    const limit = parts.length ? 74 : 75; // Continuation lines start with a space.
    if (Buffer.byteLength(current + char, "utf8") > limit) {
      parts.push(current);
      current = "";
    }
    current += char;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/** Date as YYYYMMDD (UTC calendar day). */
function icsDate(date: Date) {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

/**
 * All-day event for renewing the Microsoft client secret, 30 days before it expires (today at the
 * earliest). The UID depends on the expiry date so that importing it again updates the same event
 * instead of duplicating it.
 */
export function secretReminderIcs(options: SecretReminderOptions) {
  const now = options.now ?? new Date();
  const t = options.t ?? storageTranslator;
  const date = formatUtcDay(options.expiresAt, t.intlLocale);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const reminder = new Date(
    Math.max(today.getTime(), options.expiresAt.getTime() - SECRET_REMINDER_DAYS * DAY),
  );
  const description = [
    t("calendar.expires", { date }),
    t("secretMail.clientId", { id: options.clientId }),
    "",
    t("calendar.renew"),
    t("calendar.save", { url: options.settingsUrl }),
    t("calendar.consequence"),
  ].join("\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//CertWatch//Secret Reminder//${t.locale.toUpperCase()}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:certwatch-microsoft-secret-${icsDate(options.expiresAt)}@certwatch`,
    `DTSTAMP:${now
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "")}`,
    `DTSTART;VALUE=DATE:${icsDate(reminder)}`,
    `DTEND;VALUE=DATE:${icsDate(new Date(reminder.getTime() + DAY))}`,
    `SUMMARY:${escapeText(t("calendar.summary", { date }))}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${options.settingsUrl}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(t("calendar.alarm"))}`,
    // All-day events start at 00:00; reminder at 09:00 on the same day.
    "TRIGGER;RELATED=START:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
