import type { Translator } from "./i18n/translate";
import type { MonitorSettings } from "@/types/settings";

type DateStyle = "full" | "short";

/**
 * Formats worker timestamps in the time zone of the schedule; without a value a placeholder is
 * shown.
 */
export function formatScheduleTime(
  value: string | null,
  timeZone: string,
  t: Translator,
  dateStyle: DateStyle = "full",
) {
  return value
    ? new Intl.DateTimeFormat(t.intlLocale, { dateStyle, timeStyle: "short", timeZone }).format(
        new Date(value),
      )
    : t("scheduler.none");
}

/** Describes the next run; takes a disabled or not yet planned scheduler into account. */
export function describeNextRun(
  settings: MonitorSettings,
  t: Translator,
  dateStyle: DateStyle = "full",
) {
  if (!settings.schedulerEnabled) return t("scheduler.disabled");
  return settings.nextRunAt
    ? formatScheduleTime(settings.nextRunAt, settings.scheduleTimezone, t, dateStyle)
    : t("scheduler.planning");
}
