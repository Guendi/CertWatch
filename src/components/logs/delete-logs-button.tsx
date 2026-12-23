"use client";

import { useId, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteLogs } from "@/app/logs/actions";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import type { ActionResult } from "@/types/settings";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Portal } from "@/components/ui/portal";
import { ActionResultMessage } from "./action-result-message";

export interface DeleteLogsButtonProps {
  /** Single entry; without an ID, all logs are deleted. */
  id?: string;
  /** Reloads the list after a successful deletion. */
  onDeleted: () => Promise<void>;
}

/** Deletes one or all log entries after explicit confirmation in the dialog. */
export function DeleteLogsButton({ id, onDeleted }: DeleteLogsButtonProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>({});
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const t = useTranslation();
  const can = useCan();
  const single = id !== undefined;

  /** Opens the dialog without the message of an earlier attempt. */
  function openDialog() {
    setResult({});
    setOpen(true);
  }

  /** Deletes via the server action; errors stay visible in the open dialog. */
  function confirmDelete() {
    startTransition(async () => {
      try {
        const outcome = await deleteLogs(id);
        setResult(outcome);
        if (!outcome.error) {
          setOpen(false);
          await onDeleted();
        }
      } catch {
        setResult({ error: t("logs.deleteFailedRetry") });
      }
    });
  }

  if (!can("logs.delete")) return null;
  return (
    <div>
      <Button variant="secondary" disabled={pending} onClick={openDialog}>
        {pending ? t("common.deleting") : t(single ? "logs.delete" : "logs.deleteAll")}
      </Button>
      <ActionResultMessage result={result} />
      {open && (
        <Portal>
          <ConfirmDialog
            titleId={titleId}
            title={t(single ? "logs.deleteOneTitle" : "logs.deleteAllTitle")}
            icon={Trash2}
            description={`${t(single ? "logs.deleteOneText" : "logs.deleteAllText")} ${t("logs.irreversible")}`}
            confirmLabel={t("logs.deleteConfirm")}
            pendingLabel={t("common.deleting")}
            pending={pending}
            error={result.error}
            onClose={() => setOpen(false)}
            onConfirm={confirmDelete}
          />
        </Portal>
      )}
    </div>
  );
}
