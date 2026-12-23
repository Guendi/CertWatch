"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteDomain } from "@/app/actions";
import { useTranslation } from "@/hooks/use-translation";
import type { Domain } from "@/types/domain";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RichText } from "@/components/ui/rich-text";

export interface DeleteDomainDialogProps {
  domain: Domain;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Closes and shows the success message only after the deletion has succeeded. */
export function DeleteDomainDialog({ domain, onClose, onSuccess }: DeleteDomainDialogProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState(false);
  const t = useTranslation();

  /** Deletes after confirmation, reports success and returns the focus to the domain list. */
  function confirmDelete() {
    setError("");
    startTransition(async () => {
      try {
        await deleteDomain(domain.id);
        setRemoved(true);
        onSuccess(t("deleteDomain.removed", { hostname: domain.hostname }));
        onClose();
      } catch {
        setError(t("deleteDomain.failed"));
      }
    });
  }

  return (
    <ConfirmDialog
      titleId="delete-domain-title"
      title={t("deleteDomain.title")}
      icon={Trash2}
      description={
        <RichText
          text={t("deleteDomain.description")}
          values={{ hostname: <strong className="break-all text-ink">{domain.hostname}</strong> }}
        />
      }
      confirmLabel={t("deleteDomain.confirm")}
      pendingLabel={t("deleteDomain.pending")}
      pending={pending}
      error={error}
      // The row's delete button no longer exists afterwards; the focus moves to the list.
      returnFocusId={removed ? "domain-list" : undefined}
      onClose={onClose}
      onConfirm={confirmDelete}
    />
  );
}
