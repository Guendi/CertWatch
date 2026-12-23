"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addDomain, updateDomainGroup } from "@/app/actions";
import type { Translator } from "@/lib/i18n/translate";
import { addDomainSchema, domainGroupSchema } from "@/lib/schemas/domain";
import type { Domain, DomainActionResult } from "@/types/domain";
import { useFieldErrors } from "./use-field-errors";
import { useTranslation } from "./use-translation";

export interface UseDomainFormOptions {
  /** Domain to edit; without it, a new domain is created. */
  domain?: Domain;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/**
 * Form state and saving of the domain dialog. In edit mode the hostname is fixed and only the group
 * assignment changes. The dialog closes only after a successful save.
 */
export function useDomainForm({ domain, onClose, onSuccess }: UseDomainFormOptions) {
  const [hostname, setHostname] = useState(domain?.hostname ?? "");
  const [groupName, setGroupName] = useState(domain?.groupName ?? "");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();

  /** Validates in the browser, saves via the server action and reports success or a warning. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const input = { hostname, groupName: creatingGroup ? newGroupName : groupName };
    const schema = domain ? domainGroupSchema(creatingGroup) : addDomainSchema(creatingGroup);
    const data = fields.validate(schema, input);
    if (!data) return;

    startTransition(async () => {
      try {
        // Only the server normalizes the hostname, so it receives the raw input.
        const result: DomainActionResult = domain
          ? await updateDomainGroup(domain.id, data.groupName)
          : await addDomain(hostname, data.groupName);
        if (result.error) {
          if (!fields.showServerError(result)) setError(result.error);
          return;
        }
        onSuccess(successMessage(result, hostname, !!domain, t));
        onClose();
      } catch {
        setError(t("domainForm.saveFailed"));
      }
    });
  }

  return {
    hostname,
    setHostname,
    groupName,
    setGroupName,
    creatingGroup,
    toggleCreatingGroup: () => setCreatingGroup((value) => !value),
    newGroupName,
    setNewGroupName,
    error,
    fieldErrors: fields.errors,
    formRef: fields.formRef,
    pending,
    handleSubmit,
  };
}

/** A warning from the server (e.g. check failed) takes precedence over the success message. */
function successMessage(
  result: DomainActionResult,
  hostname: string,
  editing: boolean,
  t: Translator,
) {
  if (result.warning) return result.warning;
  return t(editing ? "domainForm.updated" : "domainForm.added", { hostname });
}
