"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { updateUserAccess } from "@/app/users/actions";
import { FormDialog } from "@/components/ui/form-dialog";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { DEFAULT_ROLE, isRole, type Role } from "@/lib/roles";
import { updateUserAccessSchema } from "@/lib/schemas/auth";
import type { AuthUser } from "@/types/auth";
import type { PermissionGroup } from "@/types/permission-group";
import { AccessFields } from "./access-fields";

export interface UserAccessDialogProps {
  user: AuthUser;
  groups: PermissionGroup[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Changes an existing user's role and group; closes only after success. */
export function UserAccessDialog({ user, groups, onClose, onSuccess }: UserAccessDialogProps) {
  const [role, setRole] = useState<Role>(isRole(user.role) ? user.role : DEFAULT_ROLE);
  const [groupId, setGroupId] = useState(user.groupId ?? "");
  const t = useTranslation();
  const form = useActionForm(updateUserAccessSchema, updateUserAccess, (message) => {
    onSuccess(message);
    onClose();
  });

  return (
    <FormDialog
      titleId="user-access-title"
      title={t("users.accessTitle")}
      description={t("users.accessDescription", { name: user.username })}
      icon={ShieldCheck}
      submitLabel={t("common.save")}
      form={form}
      onSubmit={() => form.submit({ id: user.id, role, groupId })}
      onClose={onClose}
    >
      <AccessFields
        role={role}
        groupId={groupId}
        groups={groups}
        disabled={form.pending}
        onRoleChange={setRole}
        onGroupChange={setGroupId}
      />
    </FormDialog>
  );
}
