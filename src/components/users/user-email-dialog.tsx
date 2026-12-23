"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { changeUserEmail } from "@/app/users/actions";
import { TextField } from "@/components/ui/form-fields";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { adminChangeEmailSchema } from "@/lib/schemas/auth";
import type { AuthUser } from "@/types/auth";
import { FormDialog } from "@/components/ui/form-dialog";

export interface UserEmailDialogProps {
  user: AuthUser;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Changes another user's email address; closes only after success. */
export function UserEmailDialog({ user, onClose, onSuccess }: UserEmailDialogProps) {
  const [email, setEmail] = useState(user.email);
  const t = useTranslation();
  const form = useActionForm(adminChangeEmailSchema, changeUserEmail, (message) => {
    onSuccess(message);
    onClose();
  });

  return (
    <FormDialog
      titleId="user-email-title"
      title={t("users.emailTitle")}
      description={t("users.emailDescription", { name: user.username })}
      icon={Mail}
      submitLabel={t("users.emailSubmit")}
      form={form}
      onSubmit={() => form.submit({ id: user.id, email })}
      onClose={onClose}
    >
      <TextField
        data-autofocus
        name="email"
        type="email"
        label={t("auth.emailLabel")}
        autoComplete="off"
        value={email}
        disabled={form.pending}
        onChange={(event) => setEmail(event.target.value)}
      />
    </FormDialog>
  );
}
