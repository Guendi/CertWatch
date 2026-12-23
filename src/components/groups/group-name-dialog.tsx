"use client";

import { useState, useTransition, type FormEvent } from "react";
import { FolderPlus, Pencil } from "lucide-react";
import { createGroup, renameGroup } from "@/app/group-actions";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import { groupFormSchema } from "@/lib/schemas/group";
import { Button } from "@/components/ui/button";
import { DialogActions, DialogHeader } from "@/components/ui/dialog-parts";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { Modal } from "@/components/ui/modal";
import { PendingIcon } from "@/components/ui/pending-icon";
import { GroupNameField } from "./group-name-field";

const TITLE_ID = "group-name-title";

/** Text keys and icon per mode, so that the markup stays free of nested conditions. */
const COPY = {
  create: {
    icon: FolderPlus,
    title: "groups.createTitle",
    description: "groups.createDescription",
    submitLabel: "groups.createSubmit",
  },
  rename: {
    icon: Pencil,
    title: "groups.renameTitle",
    description: "groups.renameDescription",
    submitLabel: "groups.renameSubmit",
  },
} as const;

export interface GroupNameDialogProps {
  /** Existing group to rename; without it, a new group is created. */
  group?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Creates a group or renames an existing one; closes only after success. */
export function GroupNameDialog({ group, onClose, onSuccess }: GroupNameDialogProps) {
  const [name, setName] = useState(group ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();
  const copy = group ? COPY.rename : COPY.create;

  /** Validates in the browser and saves via the matching server action; errors stay visible. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = fields.validate(groupFormSchema, { name });
    if (!data) return;
    startTransition(async () => {
      const result = group ? await renameGroup(group, data.name) : await createGroup(data.name);
      if (result.error) {
        if (!fields.showServerError(result)) setError(result.error);
        return;
      }
      onSuccess(result.success ?? "");
      onClose();
    });
  }

  return (
    <Modal titleId={TITLE_ID} onClose={onClose} closeDisabled={pending}>
      <DialogHeader titleId={TITLE_ID} title={t(copy.title)} icon={copy.icon}>
        {t(copy.description)}
      </DialogHeader>
      <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
        <FieldErrorsProvider errors={fields.errors}>
          <GroupNameField
            data-autofocus
            name="name"
            label={t("groups.nameLabel")}
            value={name}
            disabled={pending}
            onChange={setName}
          />
        </FieldErrorsProvider>
        <ErrorMessage message={error} className="mx-0" />
        <DialogActions className="mt-0">
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={pending || !name.trim()}>
            <PendingIcon pending={pending} icon={copy.icon} />
            {pending ? t("common.saving") : t(copy.submitLabel)}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}
