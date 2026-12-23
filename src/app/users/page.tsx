import { SettingsScreen } from "@/components/layout/settings-screen";
import { UserPanel } from "@/components/users/user-panel";
import { requirePagePermission } from "@/lib/auth";
import { countDomains } from "@/lib/data/domains";
import { listPermissionGroups } from "@/lib/data/permission-groups";
import { listUsers } from "@/lib/data/users";
import { toPermissionGroup } from "@/lib/permission-groups";
import { toManagedUser } from "@/lib/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** User management for administrators: create accounts and assign roles and groups. */
export default async function UsersPage() {
  await requirePagePermission("users.manage");
  const now = new Date();
  const [users, groups, domainCount] = await Promise.all([
    listUsers(),
    listPermissionGroups(),
    countDomains(),
  ]);
  return (
    <SettingsScreen page="users" domainCount={domainCount}>
      <UserPanel
        users={users.map((user) => toManagedUser(user, now))}
        groups={groups.map(toPermissionGroup)}
      />
    </SettingsScreen>
  );
}
