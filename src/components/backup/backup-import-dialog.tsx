"use client";

import { AlertTriangle, Upload } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export interface BackupImportDialogProps {
  /** false if the credentials are encrypted with a different SETTINGS_ENCRYPTION_KEY. */
  secretsReadable: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirms the replacing import and warns if the credentials cannot be read. */
export function BackupImportDialog({
  secretsReadable,
  pending,
  onClose,
  onConfirm,
}: BackupImportDialogProps) {
  const t = useTranslation();
  return (
    <ConfirmDialog
      titleId="backup-import-title"
      title={t("backup.dialogTitle")}
      icon={Upload}
      tone="brand"
      description={t("backup.dialogDescription")}
      confirmLabel={t(secretsReadable ? "backup.confirm" : "backup.confirmWithoutSecrets")}
      pendingLabel={t("backup.importing")}
      pending={pending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {!secretsReadable && <UnreadableSecretsWarning />}
    </ConfirmDialog>
  );
}

/** Red notice that the credentials cannot be carried over by the import. */
function UnreadableSecretsWarning() {
  const t = useTranslation();
  return (
    <p
      role="alert"
      className="mt-4 flex gap-2.5 rounded-md border border-solid border-red-200 bg-red-50 p-3 text-[12px] leading-[1.6] text-red-700"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <span>{t("backup.unreadableSecrets")}</span>
    </p>
  );
}
