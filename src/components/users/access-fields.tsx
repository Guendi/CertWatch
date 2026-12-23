import Link from "next/link";
import { SelectField } from "@/components/ui/form-fields";
import { useTranslation } from "@/hooks/use-translation";
import { describePermissions } from "@/lib/permission-summary";
import { ROLE_LABEL_KEYS, ROLES, isRole, type Role } from "@/lib/roles";
import { PAGE_PATHS } from "@/lib/workspace-pages";
import type { PermissionGroup } from "@/types/permission-group";

export interface AccessFieldsProps {
  role: Role;
  /** Selected group; empty as long as none is selected. */
  groupId: string;
  groups: PermissionGroup[];
  disabled: boolean;
  onRoleChange: (role: Role) => void;
  onGroupChange: (groupId: string) => void;
}

/** A user's role and group; administrators may always do everything and need no group. */
export function AccessFields({
  role,
  groupId,
  groups,
  disabled,
  onRoleChange,
  onGroupChange,
}: AccessFieldsProps) {
  const t = useTranslation();
  const selectedGroup = groups.find((group) => group.id === groupId);

  return (
    <>
      <SelectField
        name="role"
        label={t("users.roleLabel")}
        value={role}
        disabled={disabled}
        onChange={(event) => isRole(event.target.value) && onRoleChange(event.target.value)}
      >
        {ROLES.map((item) => (
          <option key={item} value={item}>
            {t(ROLE_LABEL_KEYS[item])}
          </option>
        ))}
      </SelectField>
      {role === "admin" ? (
        <p className="m-0 text-[12px] text-muted">{t("users.adminAllPermissions")}</p>
      ) : groups.length === 0 ? (
        <p className="m-0 text-[12px] text-muted">
          {t("users.noGroups")}{" "}
          <Link href={PAGE_PATHS.permissionGroups} className="text-brand hover:underline">
            {t("page.permissionGroups")}
          </Link>
        </p>
      ) : (
        <>
          <SelectField
            name="groupId"
            label={t("users.groupLabel")}
            value={groupId}
            disabled={disabled}
            onChange={(event) => onGroupChange(event.target.value)}
          >
            <option value="">{t("users.groupPlaceholder")}</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </SelectField>
          {selectedGroup && (
            <p className="m-0 text-[12px] text-muted">
              {describePermissions(selectedGroup.permissions, t)}
            </p>
          )}
        </>
      )}
    </>
  );
}
