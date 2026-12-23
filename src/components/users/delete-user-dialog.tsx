"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteUserAccount } from "@/app/users/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RichText } from "@/components/ui/rich-text";
import { useTranslation } from "@/hooks/use-translation";
import type { AuthUser } from "@/types/auth";

export interface DeleteUserDialogProps {
  user: AuthUser;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Asks before permanently deleting a user; errors appear in the dialog. */
export function DeleteUserDialog({ user, onClose, onSuccess }: DeleteUserDialogProps) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const t = useTranslation();

  function confirmDelete() {
    setError("");
    startTransition(async () => {
      const result = await deleteUserAccount({ id: user.id });
      if (result.error) {
        setError(result.error);
        return;
      }
      onSuccess(result.success ?? "");
      onClose();
    });
  }

  return (
    <ConfirmDialog
      titleId="delete-user-title"
      title={t("users.deleteTitle")}
      icon={Trash2}
      description={
        <RichText
          text={t("users.deleteDescription")}
          values={{ name: <strong className="break-all text-ink">{user.username}</strong> }}
        />
      }
      confirmLabel={t("users.deleteConfirm")}
      pendingLabel={t("common.deleting")}
      pending={pending}
      error={error}
      onClose={onClose}
      onConfirm={confirmDelete}
    />
  );
}
