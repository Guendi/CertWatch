"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { createUserAccount } from "@/app/users/actions";
import { TextField } from "@/components/ui/form-fields";
import { NewPasswordFields } from "@/components/ui/new-password-fields";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { DEFAULT_ROLE, type Role } from "@/lib/roles";
import { createUserSchema } from "@/lib/schemas/auth";
import type { PermissionGroup } from "@/types/permission-group";
import { AccessFields } from "./access-fields";
import { FormDialog } from "@/components/ui/form-dialog";

export interface CreateUserDialogProps {
  groups: PermissionGroup[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Creates a user with role and group; closes only after success. */
export function CreateUserDialog({ groups, onClose, onSuccess }: CreateUserDialogProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [role, setRole] = useState<Role>(DEFAULT_ROLE);
  const [groupId, setGroupId] = useState("");
  const t = useTranslation();
  const form = useActionForm(createUserSchema, createUserAccount, (message) => {
    onSuccess(message);
    onClose();
  });

  return (
    <FormDialog
      titleId="create-user-title"
      title={t("users.createTitle")}
      description={t("users.createDescription")}
      icon={UserPlus}
      submitLabel={t("users.createSubmit")}
      form={form}
      onSubmit={() => form.submit({ username, email, password, passwordConfirm, role, groupId })}
      onClose={onClose}
    >
      <TextField
        data-autofocus
        name="username"
        label={t("auth.usernameLabel")}
        autoComplete="off"
        value={username}
        disabled={form.pending}
        onChange={(event) => setUsername(event.target.value)}
      />
      <TextField
        name="email"
        type="email"
        label={t("auth.emailLabel")}
        autoComplete="off"
        value={email}
        disabled={form.pending}
        onChange={(event) => setEmail(event.target.value)}
      />
      <NewPasswordFields
        password={password}
        passwordConfirm={passwordConfirm}
        disabled={form.pending}
        onPasswordChange={setPassword}
        onPasswordConfirmChange={setPasswordConfirm}
      />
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
