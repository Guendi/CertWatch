import type { Translator } from "./i18n/translate";
import { PERMISSION_LABEL_KEYS, type GrantablePermission } from "./roles";

/**
 * Short description of a permission list for lists: the permissions, or "Read only" if none is
 * granted.
 */
export function describePermissions(permissions: readonly GrantablePermission[], t: Translator) {
  if (permissions.length === 0) return t("permission.readOnly");
  return permissions.map((permission) => t(PERMISSION_LABEL_KEYS[permission])).join(", ");
}
