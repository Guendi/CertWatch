import type { GrantablePermission } from "@/lib/roles";

/** Permission group as known to server and interface. */
export interface PermissionGroup {
  id: string;
  name: string;
  permissions: GrantablePermission[];
  /** Number of users who belong to the group. */
  memberCount: number;
}
