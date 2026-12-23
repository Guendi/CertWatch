import { CheckboxField } from "@/components/ui/form-fields";
import { useTranslation } from "@/hooks/use-translation";
import {
  GRANTABLE_PERMISSIONS,
  PERMISSION_LABEL_KEYS,
  type GrantablePermission,
} from "@/lib/roles";

export interface PermissionCheckboxesProps {
  permissions: GrantablePermission[];
  disabled: boolean;
  onChange: (permissions: GrantablePermission[]) => void;
}

/** All grantable permissions as checkboxes. */
export function PermissionCheckboxes({
  permissions,
  disabled,
  onChange,
}: PermissionCheckboxesProps) {
  const t = useTranslation();

  /** Adds or removes a permission. */
  function toggle(permission: GrantablePermission, granted: boolean) {
    onChange(
      granted ? [...permissions, permission] : permissions.filter((item) => item !== permission),
    );
  }

  return (
    <fieldset disabled={disabled} className="mx-0 mt-0 space-y-2 border-0 p-0">
      <legend className="mb-2 p-0 text-sm">{t("permission.legend")}</legend>
      {GRANTABLE_PERMISSIONS.map((permission) => (
        <CheckboxField
          key={permission}
          name={permission}
          label={t(PERMISSION_LABEL_KEYS[permission])}
          checked={permissions.includes(permission)}
          onChange={(event) => toggle(permission, event.target.checked)}
        />
      ))}
    </fieldset>
  );
}
