import { requireUser } from "@/lib/auth";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { getSettings } from "@/lib/settings";
import { countDomains } from "@/lib/data/domains";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Reads the schedule and worker status; does not run any certificate checks itself. */
export default async function SchedulerPage() {
  await requireUser();
  const [settings, domainCount] = await Promise.all([getSettings(), countDomains()]);
  return (
    <SettingsScreen page="scheduler" domainCount={domainCount}>
      <SettingsPanel section="scheduler" settings={settings} />
    </SettingsScreen>
  );
}
