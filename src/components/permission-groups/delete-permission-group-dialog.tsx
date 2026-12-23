"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deletePermissionGroupAction } from "@/app/permission-groups/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RichText } from "@/components/ui/rich-text";
import { useTranslation } from "@/hooks/use-translation";
import type { PermissionGroup } from "@/types/permission-group";

export interface DeletePermissionGroupDialogProps {
  group: PermissionGroup;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Asks before deleting a group; errors (e.g. it still has members) appear in the dialog. */
export function DeletePermissionGroupDialog({
  group,
  onClose,
  onSuccess,
}: DeletePermissionGroupDialogProps) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const t = useTranslation();

  function confirmDelete() {
    setError("");
    startTransition(async () => {
      const result = await deletePermissionGroupAction({ id: group.id });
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
      titleId="delete-permission-group-title"
      title={t("permissionGroup.deleteTitle")}
      icon={Trash2}
      description={
        <RichText
          text={t("permissionGroup.deleteDescription")}
          values={{ name: <strong className="break-all text-ink">{group.name}</strong> }}
        />
      }
      confirmLabel={t("permissionGroup.deleteConfirm")}
      pendingLabel={t("common.deleting")}
      pending={pending}
      error={error}
      onClose={onClose}
      onConfirm={confirmDelete}
    />
  );
}
