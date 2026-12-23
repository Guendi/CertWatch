import { Temporal } from "@js-temporal/polyfill";
import { AppError } from "./i18n/app-error";

/** Stored check schedule. */
export interface Schedule {
  /** "daily" or "weekly". */
  scheduleFrequency: string;
  /** 0 = Sunday to 6 = Saturday; only relevant for weekly checks. */
  scheduleWeekday: number;
  /** Local time as HH:MM. */
  scheduleTime: string;
  /** IANA time zone, e.g. "Europe/Zurich". */
  scheduleTimezone: string;
}

/** Calendar dates in the selected time zone, independent of the server time zone. */
export function nextScheduledRun(schedule: Schedule, after = new Date()): Date {
  if (
    !["daily", "weekly"].includes(schedule.scheduleFrequency) ||
    !Number.isInteger(schedule.scheduleWeekday) ||
    schedule.scheduleWeekday < 0 ||
    schedule.scheduleWeekday > 6 ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.scheduleTime)
  ) {
    throw new AppError("schedule.invalid");
  }
  let local: Temporal.ZonedDateTime;
  try {
    local = Temporal.Instant.fromEpochMilliseconds(after.getTime()).toZonedDateTimeISO(
      schedule.scheduleTimezone,
    );
  } catch {
    throw new AppError("schedule.invalidTimezone");
  }
  const [hour, minute] = schedule.scheduleTime.split(":").map(Number);
  for (let offset = 0; offset <= 7; offset++) {
    const day = local.toPlainDate().add({ days: offset });
    if (schedule.scheduleFrequency === "weekly" && day.dayOfWeek % 7 !== schedule.scheduleWeekday)
      continue;
    // Times that do not exist are shifted by the gap; times that occur twice use the first
    // occurrence. A daily schedule therefore runs at most once per day.
    const candidate = Temporal.ZonedDateTime.from(
      {
        timeZone: schedule.scheduleTimezone,
        year: day.year,
        month: day.month,
        day: day.day,
        hour,
        minute,
      },
      { disambiguation: "compatible" },
    );
    if (candidate.epochMilliseconds > after.getTime()) return new Date(candidate.epochMilliseconds);
  }
  throw new AppError("schedule.noNextRun");
}
