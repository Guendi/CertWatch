"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { setUserPassword } from "@/app/users/actions";
import { NewPasswordFields } from "@/components/ui/new-password-fields";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { adminSetPasswordSchema } from "@/lib/schemas/auth";
import type { AuthUser } from "@/types/auth";
import { FormDialog } from "@/components/ui/form-dialog";

export interface UserPasswordDialogProps {
  user: AuthUser;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Sets a new password for another user, whose sessions end. Closes only after success. */
export function UserPasswordDialog({ user, onClose, onSuccess }: UserPasswordDialogProps) {
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const t = useTranslation();
  const form = useActionForm(adminSetPasswordSchema, setUserPassword, (message) => {
    onSuccess(message);
    onClose();
  });

  return (
    <FormDialog
      titleId="user-password-title"
      title={t("users.passwordTitle")}
      description={t("users.passwordDescription", { name: user.username })}
      icon={KeyRound}
      submitLabel={t("users.passwordSubmit")}
      form={form}
      onSubmit={() => form.submit({ id: user.id, password, passwordConfirm })}
      onClose={onClose}
    >
      <NewPasswordFields
        focusFirst
        password={password}
        passwordConfirm={passwordConfirm}
        disabled={form.pending}
        onPasswordChange={setPassword}
        onPasswordConfirmChange={setPasswordConfirm}
      />
    </FormDialog>
  );
}
