"use client";

import type { LucideIcon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DialogActions, DialogHeader } from "@/components/ui/dialog-parts";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { Modal } from "@/components/ui/modal";
import { PendingIcon } from "@/components/ui/pending-icon";
import type { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";

export interface FormDialogProps {
  /** Must be unique in the document; names the dialog for screen readers. */
  titleId: string;
  title: string;
  description: string;
  icon: LucideIcon;
  submitLabel: string;
  /** Form state from `useActionForm`; the dialog shows its errors and pending state. */
  form: ReturnType<typeof useActionForm>;
  /** Reads the input and calls `form.submit`; the fields belong to the caller. */
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Shared frame of the management form dialogs (users and permission groups). */
export function FormDialog({
  titleId,
  title,
  description,
  icon,
  submitLabel,
  form,
  onSubmit,
  onClose,
  children,
}: FormDialogProps) {
  const t = useTranslation();
  const { fields, error, pending } = form;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A form dialog can be opened from another one, whose form must not be submitted as well.
    event.stopPropagation();
    onSubmit();
  }

  return (
    <Modal titleId={titleId} onClose={onClose} closeDisabled={pending}>
      <DialogHeader titleId={titleId} title={title} icon={icon}>
        {description}
      </DialogHeader>
      <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
        <FieldErrorsProvider errors={fields.errors}>{children}</FieldErrorsProvider>
        <ErrorMessage message={error} className="mx-0" />
        <DialogActions className="mt-0">
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            <PendingIcon pending={pending} icon={icon} />
            {pending ? t("common.saving") : submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}
