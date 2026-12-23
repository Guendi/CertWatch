"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ShieldPlus } from "lucide-react";
import { saveCertificateTarget } from "@/app/certificate-target-actions";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import { internalTargetFormSchema } from "@/lib/schemas/certificate-allowlist";
import type { StoredCertificateTarget } from "@/types/certificate-target";
import { Button } from "@/components/ui/button";
import { DialogActions, DialogHeader } from "@/components/ui/dialog-parts";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { Modal } from "@/components/ui/modal";
import { PendingIcon } from "@/components/ui/pending-icon";

interface InternalTargetDialogProps {
  target?: StoredCertificateTarget;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/**
 * Form for exactly one internal host/port/IP target, with validation shared by browser and server.
 */
export function InternalTargetDialog({ target, onClose, onSuccess }: InternalTargetDialogProps) {
  const [hostname, setHostname] = useState(target?.hostname ?? "");
  const [port, setPort] = useState(target && target.port !== 443 ? String(target.port) : "");
  const [addresses, setAddresses] = useState(target?.addresses.join(", ") ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();

  /**
   * Validates before sending; the server normalizes the host and performs the binding check again.
   */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const input = { hostname, port, addresses };
    if (!fields.validate(internalTargetFormSchema, input)) return;
    startTransition(async () => {
      try {
        const result = await saveCertificateTarget(input, target?.id);
        if (result.error) {
          if (!fields.showServerError(result)) setError(result.error);
          return;
        }
        onSuccess(result.success ?? "");
        onClose();
      } catch {
        setError(t("allowlist.saveFailed"));
      }
    });
  }

  return (
    <Modal titleId="internal-target-title" onClose={onClose} closeDisabled={pending}>
      <DialogHeader
        titleId="internal-target-title"
        title={t(target ? "allowlist.editTitle" : "allowlist.addTitle")}
        icon={ShieldPlus}
      >
        {t("allowlist.formHint")}
      </DialogHeader>
      <form ref={fields.formRef} noValidate onSubmit={submit} className="mt-6 space-y-4">
        <FieldErrorsProvider errors={fields.errors}>
          <TextField
            data-autofocus
            name="hostname"
            label={t("allowlist.hostname")}
            value={hostname}
            placeholder="example.com"
            disabled={pending}
            onChange={(event) => setHostname(event.target.value)}
          />
          <TextField
            name="port"
            label={t("allowlist.port")}
            value={port}
            inputMode="numeric"
            placeholder="443"
            disabled={pending}
            onChange={(event) => setPort(event.target.value)}
          />
          <TextField
            name="addresses"
            label={t("allowlist.addresses")}
            value={addresses}
            placeholder="IPv4, IPv6"
            disabled={pending}
            onChange={(event) => setAddresses(event.target.value)}
          />
        </FieldErrorsProvider>
        <ErrorMessage message={error} className="mx-0" />
        <DialogActions>
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            <PendingIcon pending={pending} icon={ShieldPlus} />
            {t(pending ? "common.saving" : "allowlist.save")}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}
