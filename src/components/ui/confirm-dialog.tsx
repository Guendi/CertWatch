"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "./button";
import { DialogActions, DialogHeader, type DialogTone } from "./dialog-parts";
import { ErrorMessage } from "./error-message";
import { Modal } from "./modal";
import { PendingIcon } from "./pending-icon";

export interface ConfirmDialogProps {
  titleId: string;
  title: ReactNode;
  icon: LucideIcon;
  /** `danger` colors the icon and confirm button red (e.g. for deletions). */
  tone?: DialogTone;
  /** Explanation below the title. */
  description: ReactNode;
  /** Additional content between description and buttons, such as select fields or notices. */
  children?: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  pending: boolean;
  error?: string;
  /** Focus target after closing if the triggering button no longer exists. */
  returnFocusId?: string;
  /** Focuses the cancel button on opening; if there is form content, that receives the focus. */
  autoFocusCancel?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation dialog for actions with serious consequences. While the action is running, neither
 * the dialog nor its buttons can be used; errors appear in the dialog without closing it.
 */
export function ConfirmDialog({
  titleId,
  title,
  icon,
  tone = "danger",
  description,
  children,
  confirmLabel,
  pendingLabel,
  pending,
  error = "",
  returnFocusId,
  autoFocusCancel = true,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const t = useTranslation();
  return (
    <Modal
      titleId={titleId}
      onClose={onClose}
      closeDisabled={pending}
      returnFocusId={returnFocusId}
    >
      <DialogHeader titleId={titleId} title={title} icon={icon} tone={tone}>
        {description}
      </DialogHeader>
      {children}
      <ErrorMessage message={error} className="mx-0" />
      <DialogActions>
        <Button
          data-autofocus={autoFocusCancel ? true : undefined}
          variant="secondary"
          disabled={pending}
          onClick={onClose}
        >
          {t("common.cancel")}
        </Button>
        <Button
          variant={tone === "danger" ? "danger" : "primary"}
          disabled={pending}
          onClick={onConfirm}
        >
          <PendingIcon pending={pending} icon={icon} />
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </DialogActions>
    </Modal>
  );
}
