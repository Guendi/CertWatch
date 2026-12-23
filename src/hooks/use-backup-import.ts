"use client";

import { useRef, useState, useTransition } from "react";
import { importBackup, inspectBackup } from "@/app/backup-actions";
import { BACKUP_TOO_LARGE_KEY, exceedsBackupLimit } from "@/lib/backup-limits";
import { useTranslation } from "./use-translation";

/** Visible feedback below the heading of the backup section. */
export interface BackupFeedback {
  message: string;
  failed: boolean;
}

const NO_FEEDBACK: BackupFeedback = { message: "", failed: false };

/**
 * Backup import flow: pre-check the file on the server, show the confirmation and import. The file
 * input is cleared after every completion so that the same file can be selected again.
 */
export function useBackupImport() {
  const fileInput = useRef<HTMLInputElement>(null);
  // Separate states: the dialog opens while the pre-check is still running. If both shared one
  // state, its buttons would be disabled on opening and would not receive focus.
  const [inspecting, startInspection] = useTransition();
  const [importing, startImport] = useTransition();
  const [feedback, setFeedback] = useState<BackupFeedback>(NO_FEEDBACK);
  const [chosenFile, setChosenFile] = useState<File>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [secretsReadable, setSecretsReadable] = useState(true);
  const t = useTranslation();

  /** Resets the file selection. */
  function resetFileInput() {
    if (fileInput.current) fileInput.current.value = "";
  }

  /** Checks the selected file and opens the confirmation without a native browser alert. */
  function chooseFile(file?: File) {
    if (!file) return;
    if (exceedsBackupLimit(file)) {
      setFeedback({ message: t(BACKUP_TOO_LARGE_KEY), failed: true });
      return;
    }
    startInspection(async () => {
      const result = await inspectBackup(file);
      if (result.error !== undefined) {
        setFeedback({ message: result.error, failed: true });
        resetFileInput();
        return;
      }
      setFeedback(NO_FEEDBACK);
      setChosenFile(file);
      setSecretsReadable(result.secretsReadable);
      setDialogOpen(true);
    });
  }

  /** Imports the backup; unreadable credentials are skipped after the notice in the dialog. */
  function confirmImport() {
    if (!chosenFile) return;
    setFeedback({ message: t("backup.progress"), failed: false });
    startImport(async () => {
      const result = await importBackup(chosenFile, !secretsReadable);
      if (result.requiresPasswordConfirmation) {
        // The key has changed since the pre-check: add the notice in the same dialog.
        setSecretsReadable(false);
        setFeedback(NO_FEEDBACK);
        return;
      }
      setDialogOpen(false);
      setFeedback({ message: result.error ?? result.success ?? "", failed: !!result.error });
      setChosenFile(undefined);
      resetFileInput();
    });
  }

  /** Discards the loaded file and closes the import dialog. */
  function closeDialog() {
    setDialogOpen(false);
    setChosenFile(undefined);
    resetFileInput();
  }

  return {
    fileInput,
    /** Check or import is running; disables the import button. */
    pending: inspecting || importing,
    /** Only the import itself disables the buttons in the dialog. */
    importing,
    feedback,
    dialogOpen,
    secretsReadable,
    chooseFile,
    confirmImport,
    closeDialog,
  };
}
