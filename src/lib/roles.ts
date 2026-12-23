import type { AuthUser } from "../types/auth";
import type { MessageKey } from "./i18n/messages/en";

/**
 * Roles and permissions. The role stays flat: administrators may do everything, users only what the
 * permission group allows that an administrator assigned to them. Checks always use a permission,
 * never a role name. A new role or permission is one entry in these lists and needs no database
 * migration.
 */
export const ROLES = ["admin", "user"] as const;
export type Role = (typeof ROLES)[number];

/** Permissions that an administrator can grant to a permission group. */
export const GRANTABLE_PERMISSIONS = [
  "domains.manage",
  "domains.check",
  "mail.configure",
  "scheduler.edit",
  "logs.read",
  "logs.delete",
  "system.manage",
] as const;
export type GrantablePermission = (typeof GRANTABLE_PERMISSIONS)[number];

/**
 * For administrators only, cannot be granted to a group. `mail.server` is one of them because
 * password reset links also go through the mail server: whoever changes it could have an
 * administrator's link delivered to themselves and take over that account.
 */
export type AdminPermission = "users.manage" | "mail.server";
export type Permission = GrantablePermission | AdminPermission;

/** Default for new users; deliberately the role with the fewest permissions. */
export const DEFAULT_ROLE: Role = "user";

/** Display name of each role as a translation key. */
export const ROLE_LABEL_KEYS = {
  admin: "role.admin",
  user: "role.user",
} as const satisfies Record<Role, MessageKey>;

/** Display name and explanation of each grantable permission as translation keys. */
export const PERMISSION_LABEL_KEYS = {
  "domains.manage": "permission.domainsManage",
  "domains.check": "permission.domainsCheck",
  "mail.configure": "permission.mailConfigure",
  "scheduler.edit": "permission.schedulerEdit",
  "logs.read": "permission.logsRead",
  "logs.delete": "permission.logsDelete",
  "system.manage": "permission.systemManage",
} as const satisfies Record<GrantablePermission, MessageKey>;

/** Recognizes a stored role key; unknown values (e.g. removed roles) are not a role. */
export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

function isGrantable(value: string): value is GrantablePermission {
  return (GRANTABLE_PERMISSIONS as readonly string[]).includes(value);
}

/** Reads the stored list; unknown entries (e.g. removed permissions) are dropped. */
export function parsePermissions(stored: string): GrantablePermission[] {
  return stored.split(",").filter(isGrantable);
}

/** Stores the list without duplicates in a fixed order so that equal permissions look the same. */
export function serializePermissions(permissions: readonly string[]) {
  return GRANTABLE_PERMISSIONS.filter((permission) => permissions.includes(permission)).join(",");
}

/** Checks whether a user may perform an action; administrators may do everything. */
export function hasPermission(
  user: Pick<AuthUser, "role" | "permissions">,
  permission: Permission,
) {
  if (user.role === "admin") return true;
  return isGrantable(permission) && user.permissions.includes(permission);
}
