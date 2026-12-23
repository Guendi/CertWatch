"use client";

import { useState, useTransition, type FormEvent } from "react";
import { saveLogRetention } from "@/app/logs/actions";
import { useCan } from "@/hooks/use-current-user";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import { MAX_RETENTION_DAYS, retentionFormSchema } from "@/lib/schemas/logs";
import { formValues } from "@/lib/validation";
import type { ActionResult } from "@/types/settings";
import { Button } from "@/components/ui/button";
import { FieldError, FieldErrorsProvider, useFieldError } from "@/components/ui/field-error";
import { Panel } from "@/components/ui/panel";
import { ActionResultMessage } from "./action-result-message";
import { DeleteLogsButton } from "./delete-logs-button";

export interface LogControlsProps {
  /** Stored retention period in days; 0 means unlimited. */
  days: number;
  onDeleted: () => Promise<void>;
}

/** Management section: set the retention period and delete all logs. */
export function LogControls({ days, onDeleted }: LogControlsProps) {
  const t = useTranslation();
  const can = useCan();
  if (!can("logs.delete")) return null;
  return (
    <Panel className="mt-6 border-line">
      <h2>{t("logs.manage")}</h2>
      <LogRetentionForm days={days} />
      <DeleteLogsButton onDeleted={onDeleted} />
    </Panel>
  );
}

interface LogRetentionFormProps {
  days: number;
}

/** Form for the automatic deletion of older entries by the worker. */
function LogRetentionForm({ days }: LogRetentionFormProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>({});
  const fields = useFieldErrors();
  const t = useTranslation();

  /** Validates in the browser and saves; field errors appear below the input. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult({});
    const form = new FormData(event.currentTarget);
    if (!fields.validate(retentionFormSchema, formValues(form))) return;
    startTransition(async () => {
      const saved = await saveLogRetention(form);
      if (!fields.showServerError(saved)) setResult(saved);
    });
  }

  return (
    <>
      <form
        ref={fields.formRef}
        noValidate
        className="mt-4 flex flex-wrap items-start gap-3"
        onSubmit={handleSubmit}
      >
        <FieldErrorsProvider errors={fields.errors}>
          <RetentionDaysField days={days} />
        </FieldErrorsProvider>
        <Button type="submit" disabled={pending} className="mt-7">
          {t(pending ? "logs.retentionSaving" : "common.save")}
        </Button>
      </form>
      <p className="text-sm text-muted">{t("logs.retentionHint")}</p>
      <ActionResultMessage result={result} />
    </>
  );
}

interface RetentionDaysFieldProps {
  /** Stored retention period as the initial value. */
  days: number;
}

/** Input for the retention period in days with the error message below the field. */
function RetentionDaysField({ days }: RetentionDaysFieldProps) {
  const t = useTranslation();
  const field = useFieldError("days");
  return (
    <div className="grid gap-1 text-sm">
      <label className="grid gap-2">
        {t("logs.retentionLabel")}
        <input
          className="rounded-lg border border-solid border-line px-3 py-2"
          name="days"
          type="number"
          min={0}
          max={MAX_RETENTION_DAYS}
          step={1}
          required
          defaultValue={days}
          {...field.inputProps}
        />
      </label>
      <FieldError id={field.errorId} message={field.message} />
    </div>
  );
}
