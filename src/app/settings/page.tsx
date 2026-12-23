import { requirePagePermission } from "@/lib/auth";
import { BackupPanel } from "@/components/backup/backup-panel";
import { GroupPanel } from "@/components/groups/group-panel";
import { InternalTargetPanel } from "@/components/certificates/internal-target-panel";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { SettingsTabs, type SettingsTab } from "@/components/layout/settings-tabs";
import { countDomains } from "@/lib/data/domains";
import { listGroupSummaries } from "@/lib/data/groups";
import { listInternalCertificateTargets } from "@/lib/data/certificate-targets";
import type { SearchParamsPageProps } from "@/types/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Settings page with backups, groups and permanently stored internal TLS targets. */
export default async function SettingsPage({ searchParams }: SearchParamsPageProps) {
  await requirePagePermission("system.manage");
  const requested = (await searchParams).tab;
  const tab: SettingsTab =
    requested === "groups" || requested === "internal" ? requested : "backup";
  // All tabs are loaded so that switching works without a server round trip.
  const [domainCount, groups, targets] = await Promise.all([
    countDomains(),
    listGroupSummaries(),
    listInternalCertificateTargets(),
  ]);
  return (
    <SettingsScreen page="settings" domainCount={domainCount}>
      <SettingsTabs
        initial={tab}
        panels={{
          backup: <BackupPanel />,
          groups: <GroupPanel groups={groups} />,
          internal: <InternalTargetPanel targets={targets} />,
        }}
      />
    </SettingsScreen>
  );
}
