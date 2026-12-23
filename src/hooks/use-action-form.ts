"use client";

import { useState, useTransition } from "react";
import type { z } from "zod";
import type { ActionResult } from "@/types/settings";
import { useFieldErrors } from "./use-field-errors";

/**
 * Shared flow of the forms in "My account" and in the user management dialogs: validate with the
 * schema in the browser, call the server action and show errors at the field or in general.
 * `onSuccess` receives the success message and, for a new record, its ID; it usually clears the
 * fields. After an error the input is kept.
 */
export function useActionForm(
  schema: z.ZodType,
  action: (input: unknown) => Promise<ActionResult>,
  onSuccess: (message: string, createdId?: string) => void,
) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();

  function submit(input: unknown) {
    setError("");
    if (!fields.validate(schema, input)) return;
    startTransition(async () => {
      const result = await action(input);
      if (result.error) {
        if (!fields.showServerError(result)) setError(result.error);
        return;
      }
      onSuccess(result.success ?? "", result.id);
    });
  }

  return { fields, error, pending, submit };
}
