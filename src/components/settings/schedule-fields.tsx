"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/use-translation";
import type { MonitorSettings } from "@/types/settings";
import { CheckboxField, SelectField, TextField } from "@/components/ui/form-fields";

/** Weekdays starting with Monday; the value follows `Date.getDay()` (0 = Sunday). */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;

/** Suggested time zones for Germany, Austria and Switzerland. */
const COMMON_TIMEZONES = ["Europe/Zurich", "Europe/Berlin", "Europe/Vienna", "UTC"];

/** Stored time zone first, then the suggestions without duplicates. */
function timezoneOptions(current: string) {
  return Array.from(new Set([current, ...COMMON_TIMEZONES]));
}

export interface ScheduleFieldsProps {
  settings: MonitorSettings;
}

/** Calendar form with daily/weekly rhythm, local time and activation. */
export function ScheduleFields({ settings }: ScheduleFieldsProps) {
  const [frequency, setFrequency] = useState(settings.scheduleFrequency);
  const t = useTranslation();

  return (
    <>
      <SelectField
        label={t("schedule.frequency")}
        name="scheduleFrequency"
        value={frequency}
        onChange={(event) => setFrequency(event.target.value)}
      >
        <option value="daily">{t("schedule.daily")}</option>
        <option value="weekly">{t("schedule.weekly")}</option>
      </SelectField>
      <SelectField
        label={t("schedule.weekday")}
        name="scheduleWeekday"
        defaultValue={settings.scheduleWeekday}
        // Stays in the form while hidden so that the weekday is kept when switching.
        hidden={frequency !== "weekly"}
      >
        {WEEKDAYS.map((value) => (
          <option key={value} value={value}>
            {t(`weekday.${value}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        label={t("schedule.time")}
        name="scheduleTime"
        type="time"
        defaultValue={settings.scheduleTime}
        required
      />
      <SelectField
        label={t("schedule.timezone")}
        name="scheduleTimezone"
        defaultValue={settings.scheduleTimezone}
      >
        {timezoneOptions(settings.scheduleTimezone).map((zone) => (
          <option key={zone} value={zone}>
            {zone}
          </option>
        ))}
      </SelectField>
      <CheckboxField
        label={t("schedule.enabled")}
        name="schedulerEnabled"
        defaultChecked={settings.schedulerEnabled}
      />
    </>
  );
}
