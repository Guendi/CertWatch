import { requirePagePermission } from "@/lib/auth";
import { observeSchedulerHealth } from "@/lib/audit";
import { countDomains } from "@/lib/data/domains";
import { loadLogRetentionDays } from "@/lib/data/settings";
import { getLogPage } from "@/lib/log-query";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { LogBrowser } from "@/components/logs/log-browser";
import type { SearchParamsPageProps } from "@/types/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Log page: checks the worker heartbeat first so that an outage already appears in the log. */
export default async function LogsPage({ searchParams }: SearchParamsPageProps) {
  await requirePagePermission("logs.read");
  await observeSchedulerHealth();
  const params = await searchParams;
  const [initial, domainCount, retentionDays] = await Promise.all([
    getLogPage(params),
    countDomains(),
    loadLogRetentionDays(),
  ]);
  return (
    <SettingsScreen page="logs" domainCount={domainCount}>
      <LogBrowser initial={initial} days={retentionDays} />
    </SettingsScreen>
  );
}
