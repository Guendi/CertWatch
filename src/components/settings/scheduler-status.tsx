"use client";

import { LogRefresh } from "@/components/logs/log-refresh";
import { RichText } from "@/components/ui/rich-text";
import { useTranslation } from "@/hooks/use-translation";
import { translateStoredText } from "@/lib/i18n/translate";
import { describeNextRun, formatScheduleTime } from "@/lib/scheduler-display";
import type { MonitorSettings } from "@/types/settings";

export interface SchedulerStatusProps {
  settings: MonitorSettings;
}

/** Refreshes only the stored status data; does not trigger a certificate check itself. */
export function SchedulerStatus({ settings }: SchedulerStatusProps) {
  const t = useTranslation();
  /** Formats worker timestamps in the same time zone as the schedule. */
  const formatTime = (value: string | null) =>
    formatScheduleTime(value, settings.scheduleTimezone, t);
  const showTimezone = settings.schedulerEnabled && settings.nextRunAt;

  return (
    <div className="mt-5 text-sm">
      <WorkerReachability online={settings.workerOnline} />
      <p>{t("scheduler.lastHeartbeat", { time: formatTime(settings.schedulerHeartbeatAt) })}</p>
      <p>
        {t("scheduler.nextRun", { time: describeNextRun(settings, t) })}
        {showTimezone && ` (${settings.scheduleTimezone})`}
      </p>
      <p>
        {t("scheduler.lastRun", { time: formatTime(settings.lastRunAt) })}
        {/* The last error is stored in English; known texts are translated. */}
        {settings.lastError ? ` – ${translateStoredText(settings.lastError, t)}` : ""}
      </p>
      <p className="text-[#69756c]">{t("scheduler.explanation")}</p>
      <LogRefresh />
    </div>
  );
}

interface WorkerReachabilityProps {
  /** The last heartbeat is less than 90 seconds old. */
  online: boolean;
}

/** Reachability of the worker; during an outage with a hint on how to start it. */
function WorkerReachability({ online }: WorkerReachabilityProps) {
  const t = useTranslation();
  if (online) return <p className="font-semibold text-brand">{t("scheduler.reachable")}</p>;
  return (
    <>
      <p className="font-semibold text-amber-800">{t("scheduler.unreachable")}</p>
      <p>
        <RichText
          text={t("scheduler.unreachableHint")}
          values={{
            dev: <code>npm run dev</code>,
            start: <code>npm start</code>,
            worker: <code>npm run scheduler</code>,
          }}
        />
      </p>
    </>
  );
}
