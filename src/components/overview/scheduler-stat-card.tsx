import { Clock3 } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { getTranslator } from "@/lib/i18n/server";
import { describeNextRun, formatScheduleTime } from "@/lib/scheduler-display";
import { PAGE_PATHS } from "@/lib/workspace-pages";
import type { MonitorSettings } from "@/types/settings";

export interface SchedulerStatCardProps {
  settings: MonitorSettings;
}

/** Next scheduled and last completed run; an unreachable worker is marked yellow. */
export async function SchedulerStatCard({ settings }: SchedulerStatCardProps) {
  const t = await getTranslator();
  const lastRun = formatScheduleTime(settings.lastRunAt, settings.scheduleTimezone, t, "short");
  return (
    <StatCard
      href={PAGE_PATHS.scheduler}
      title={t("stats.scheduler.title")}
      value={describeNextRun(settings, t, "short")}
      icon={Clock3}
      tone={settings.workerOnline ? "valid" : "soon"}
      caption={t("stats.scheduler.caption", { time: lastRun })}
    />
  );
}
