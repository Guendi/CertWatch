"use client";

import { Download, Upload } from "lucide-react";
import { useBackupImport } from "@/hooks/use-backup-import";
import { useTranslation } from "@/hooks/use-translation";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button, buttonStyles } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Portal } from "@/components/ui/portal";
import { BackupImportDialog } from "./backup-import-dialog";

/** Offers download and confirmed file import on a compact management page. */
export function BackupPanel() {
  const backup = useBackupImport();
  const t = useTranslation();

  return (
    <Panel className="my-6">
      <h2>{t("backup.title")}</h2>
      <ActionFeedback
        message={backup.feedback.message}
        pending={backup.pending}
        failed={backup.feedback.failed}
      />
      <p className="text-sm text-[#69756c]">{t("backup.intro")}</p>
      <div className="flex flex-wrap gap-3">
        {/* Regular download link: the route serves the file with Content-Disposition. */}
        <a href="/api/backup" download className={buttonStyles("primary")}>
          <Download size={16} /> {t("backup.export")}
        </a>
        <Button
          variant="secondary"
          disabled={backup.pending}
          onClick={() => backup.fileInput.current?.click()}
        >
          <Upload size={16} /> {t(backup.pending ? "backup.importing" : "backup.import")}
        </Button>
        <input
          ref={backup.fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => void backup.chooseFile(event.target.files?.[0])}
        />
      </div>
      <p className="text-xs text-muted">{t("backup.importNote")}</p>
      {backup.dialogOpen && (
        <Portal>
          <BackupImportDialog
            secretsReadable={backup.secretsReadable}
            pending={backup.importing}
            onClose={backup.closeDialog}
            onConfirm={backup.confirmImport}
          />
        </Portal>
      )}
    </Panel>
  );
}
