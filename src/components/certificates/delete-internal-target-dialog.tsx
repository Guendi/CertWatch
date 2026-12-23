"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { removeCertificateTarget } from "@/app/certificate-target-actions";
import { useTranslation } from "@/hooks/use-translation";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { StoredCertificateTarget } from "@/types/certificate-target";

interface DeleteInternalTargetDialogProps {
  target: StoredCertificateTarget;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Confirms revoking an internal target; the monitored domain is kept. */
export function DeleteInternalTargetDialog({
  target,
  onClose,
  onSuccess,
}: DeleteInternalTargetDialogProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const t = useTranslation();

  /** Removes only the selected rule and shows errors in the dialog. */
  function remove() {
    setError("");
    startTransition(async () => {
      try {
        const result = await removeCertificateTarget(target.id);
        if (result.error) {
          setError(result.error);
          return;
        }
        onSuccess(result.success ?? "");
        onClose();
      } catch {
        setError(t("allowlist.saveFailed"));
      }
    });
  }

  return (
    <ConfirmDialog
      titleId="delete-internal-target-title"
      title={t("allowlist.deleteTitle")}
      icon={Trash2}
      description={t("allowlist.deleteDescription", {
        target: `${target.hostname}:${target.port}`,
      })}
      confirmLabel={t("allowlist.remove")}
      pendingLabel={t("common.deleting")}
      pending={pending}
      error={error}
      onClose={onClose}
      onConfirm={remove}
    />
  );
}
