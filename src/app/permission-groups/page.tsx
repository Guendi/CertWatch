import { PermissionGroupPanel } from "@/components/permission-groups/permission-group-panel";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { requirePagePermission } from "@/lib/auth";
import { countDomains } from "@/lib/data/domains";
import { listPermissionGroups } from "@/lib/data/permission-groups";
import { toPermissionGroup } from "@/lib/permission-groups";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Permission groups for administrators: create groups and define what their members may do. */
export default async function PermissionGroupsPage() {
  await requirePagePermission("users.manage");
  const [groups, domainCount] = await Promise.all([listPermissionGroups(), countDomains()]);
  return (
    <SettingsScreen page="permissionGroups" domainCount={domainCount}>
      <PermissionGroupPanel groups={groups.map(toPermissionGroup)} />
    </SettingsScreen>
  );
}
