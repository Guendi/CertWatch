"use client";

import { Plus } from "lucide-react";
import type { Domain } from "@/types/domain";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { useDomainForm } from "@/hooks/use-domain-form";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";
import { DomainIcon } from "@/components/ui/domain-icon";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { Modal } from "@/components/ui/modal";
import { PendingIcon } from "@/components/ui/pending-icon";
import { GroupPicker } from "./group-picker";
import { HostnameField } from "./hostname-field";

const TITLE_ID = "add-domain-title";

/** Text keys per mode, so that the markup stays free of nested conditions. */
const COPY = {
  add: {
    title: "domainForm.addTitle",
    description: "domainForm.addDescription",
    hint: "domainForm.addHint",
    submitLabel: "domainForm.addSubmit",
    pendingLabel: "domainForm.addPending",
  },
  edit: {
    title: "domainForm.editTitle",
    description: "domainForm.editDescription",
    hint: "domainForm.editHint",
    submitLabel: "domainForm.editSubmit",
    pendingLabel: "common.saving",
  },
} satisfies Record<string, Record<string, MessageKey>>;

export interface AddDomainDialogProps {
  /** Existing groups to choose from. */
  groups: string[];
  /** Domain to edit; without it, the dialog creates a new domain. */
  domain?: Domain;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Self-contained domain form for adding or regrouping, with local loading and error state. */
export function AddDomainDialog({ onClose, onSuccess, groups, domain }: AddDomainDialogProps) {
  const form = useDomainForm({ domain, onClose, onSuccess });
  const t = useTranslation();
  const editing = !!domain;
  const copy = editing ? COPY.edit : COPY.add;

  return (
    <Modal titleId={TITLE_ID} onClose={onClose} closeDisabled={form.pending}>
      <DomainIcon size={27} />
      <h2 id={TITLE_ID} className="mt-5 text-[22px]">
        {t(copy.title)}
      </h2>
      <p className="text-[12px] leading-[1.8] text-[#849087]">{t(copy.description)}</p>
      <form ref={form.formRef} noValidate onSubmit={form.handleSubmit} className="mt-6">
        <FieldErrorsProvider errors={form.fieldErrors}>
          <HostnameField
            value={form.hostname}
            hint={t(copy.hint)}
            // When editing, the hostname is fixed; the focus then starts in the group selection.
            autoFocus={!editing}
            disabled={form.pending || editing}
            onChange={form.setHostname}
          />
          <GroupPicker
            groups={groups}
            selected={form.groupName}
            creating={form.creatingGroup}
            newGroupName={form.newGroupName}
            disabled={form.pending}
            autoFocus={editing}
            onSelect={form.setGroupName}
            onToggleCreating={form.toggleCreatingGroup}
            onNewGroupNameChange={form.setNewGroupName}
          />
        </FieldErrorsProvider>
        <ErrorMessage message={form.error} className="mx-0" />
        <Button type="submit" disabled={form.pending || !form.hostname.trim()} className="w-full">
          <PendingIcon pending={form.pending} icon={Plus} size={17} />
          {t(form.pending ? copy.pendingLabel : copy.submitLabel)}
        </Button>
      </form>
    </Modal>
  );
}
