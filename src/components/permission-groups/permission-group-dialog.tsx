"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  createPermissionGroupAction,
  updatePermissionGroupAction,
} from "@/app/permission-groups/actions";
import { FormDialog } from "@/components/ui/form-dialog";
import { TextField } from "@/components/ui/form-fields";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import type { GrantablePermission } from "@/lib/roles";
import { permissionGroupSchema, updatePermissionGroupSchema } from "@/lib/schemas/permission-group";
import type { PermissionGroup } from "@/types/permission-group";
import { PermissionCheckboxes } from "./permission-checkboxes";

export interface PermissionGroupDialogProps {
  /** Existing group to edit; without it, a new one is created. */
  group?: PermissionGroup;
  onClose: () => void;
  /** Receives the message and, for a new group, its ID. */
  onSuccess: (message: string, createdId?: string) => void;
}

/** Creates or changes a permission group; closes only after success. */
export function PermissionGroupDialog({ group, onClose, onSuccess }: PermissionGroupDialogProps) {
  const [name, setName] = useState(group?.name ?? "");
  const [permissions, setPermissions] = useState<GrantablePermission[]>(group?.permissions ?? []);
  const t = useTranslation();
  const form = useActionForm(
    group ? updatePermissionGroupSchema : permissionGroupSchema,
    group ? updatePermissionGroupAction : createPermissionGroupAction,
    (message, createdId) => {
      onSuccess(message, createdId);
      onClose();
    },
  );

  return (
    <FormDialog
      titleId="permission-group-title"
      title={group ? t("permissionGroup.editTitle") : t("permissionGroup.createTitle")}
      description={
        group
          ? t("permissionGroup.editDescription", { name: group.name })
          : t("permissionGroup.createDescription")
      }
      icon={ShieldCheck}
      submitLabel={group ? t("common.save") : t("permissionGroup.createSubmit")}
      form={form}
      onSubmit={() => form.submit({ ...(group ? { id: group.id } : {}), name, permissions })}
      onClose={onClose}
    >
      <TextField
        data-autofocus
        name="name"
        label={t("permissionGroup.nameLabel")}
        autoComplete="off"
        value={name}
        disabled={form.pending}
        onChange={(event) => setName(event.target.value)}
      />
      <PermissionCheckboxes
        permissions={permissions}
        disabled={form.pending}
        onChange={setPermissions}
      />
    </FormDialog>
  );
}
