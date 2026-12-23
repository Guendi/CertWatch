import { useState } from "react";
import { ShieldPlus } from "lucide-react";
import { PermissionGroupDialog } from "@/components/permission-groups/permission-group-dialog";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/form-fields";
import { Portal } from "@/components/ui/portal";
import { useTranslation } from "@/hooks/use-translation";
import { describePermissions } from "@/lib/permission-summary";
import { ROLE_LABEL_KEYS, ROLES, isRole, type Role } from "@/lib/roles";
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
      ) : (
        <PermissionGroupField
          groupId={groupId}
          groups={groups}
          disabled={disabled}
          onGroupChange={onGroupChange}
        />
      )}
    </>
  );
}

type PermissionGroupFieldProps = Pick<
  AccessFieldsProps,
  "groupId" | "groups" | "disabled" | "onGroupChange"
>;

/**
 * Selection of the group. A missing group can be created in a dialog on top, so that the input of
 * the user form is kept; the new group is then selected.
 */
function PermissionGroupField({
  groupId,
  groups,
  disabled,
  onGroupChange,
}: PermissionGroupFieldProps) {
  const [creating, setCreating] = useState(false);
  const t = useTranslation();
  const selectedGroup = groups.find((group) => group.id === groupId);

  return (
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
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 text-[12px] text-muted">
          {selectedGroup && describePermissions(selectedGroup.permissions, t)}
          {groups.length === 0 && t("users.noGroups")}
        </p>
        <Button variant="secondary" disabled={disabled} onClick={() => setCreating(true)}>
          <ShieldPlus size={15} /> {t("users.newGroup")}
        </Button>
      </div>
      {creating && (
        <Portal>
          <PermissionGroupDialog
            onClose={() => setCreating(false)}
            onSuccess={(_message, createdId) => createdId && onGroupChange(createdId)}
          />
        </Portal>
      )}
    </>
  );
}
