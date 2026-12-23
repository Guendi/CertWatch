import { requireUser } from "@/lib/auth";
import { countLogs } from "@/lib/data/audit-log";
import { loadDomains } from "@/lib/data/domains";
import { getTranslator } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { countDomainStatuses, domainListHref } from "@/lib/domain-display";
import { isMailConfigured } from "@/lib/mail-readiness";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { StatGrid } from "@/components/dashboard/stat-grid";
import { StatCard } from "@/components/dashboard/stat-card";
import { getDomainStatCards } from "@/components/dashboard/domain-stat-cards";
import { LogStatCard } from "@/components/overview/log-stat-card";
import { MailStatCard } from "@/components/overview/mail-stat-card";
import { SchedulerStatCard } from "@/components/overview/scheduler-stat-card";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Start page: condenses certificates, logs, mail delivery and scheduler into linked key figures.
 */
export default async function OverviewPage() {
  await requireUser();
  // Settings first: the scheduler check they include may itself write a log entry.
  const settings = await getSettings();
  const [domains, logTotal, logErrors, t] = await Promise.all([
    loadDomains(),
    countLogs(),
    countLogs({ level: "error" }),
    getTranslator(),
  ]);
  const domainCards = getDomainStatCards(domains.length, countDomainStatuses(domains), t);
  return (
    <SettingsScreen page="overview" domainCount={domains.length}>
      <div className="mt-7.5">
        <StatGrid label={t("stats.certificates")}>
          {domainCards.map(({ filter, ...card }) => (
            <StatCard key={filter} {...card} href={domainListHref(filter)} />
          ))}
        </StatGrid>
        <StatGrid label={t("stats.system")} columns={3}>
          <LogStatCard total={logTotal} errors={logErrors} />
          <MailStatCard configured={isMailConfigured(settings)} />
          <SchedulerStatCard settings={settings} />
        </StatGrid>
      </div>
    </SettingsScreen>
  );
}
