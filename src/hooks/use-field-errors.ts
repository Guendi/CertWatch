"use client";

import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { toFieldIssues, translateIssues, type FieldErrors } from "@/lib/validation";
import { useTranslation } from "./use-translation";

/** Error result of a server action, with a field if applicable. */
interface FieldResult {
  error?: string;
  field?: string;
}

/**
 * Field errors of a form: validation in the browser with the same schema as on the server, plus
 * field errors returned by the server. After an error, the first invalid field receives the focus
 * as soon as it is usable (a fieldset stays disabled while saving).
 */
export function useFieldErrors() {
  const t = useTranslation();
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const focusTarget = useRef<string | null>(null);

  useEffect(() => {
    const element = focusTarget.current && formRef.current?.elements.namedItem(focusTarget.current);
    if (element instanceof HTMLElement && !element.matches(":disabled")) {
      element.focus();
      focusTarget.current = null;
    }
  });

  /**
   * Validates input and shows the errors per field. Returns the validated data or null. `focus:
   * false` rechecks silently, e.g. when a field is left.
   */
  function validate<S extends z.ZodType>(
    schema: S,
    input: unknown,
    focus = true,
  ): z.output<S> | null {
    const result = schema.safeParse(input);
    if (result.success) {
      setErrors({});
      return result.data;
    }
    const issues = toFieldIssues(result.error);
    setErrors(translateIssues(issues, t));
    if (focus) focusTarget.current = issues[0].field;
    return null;
  }

  /**
   * Shows a field error from the server at the field. Returns false if the error has no field or
   * the field is missing in the form; the caller then shows the message in general.
   */
  function showServerError(result: FieldResult) {
    const { error, field } = result;
    if (!error || !field) return false;
    if (formRef.current && !formRef.current.elements.namedItem(field)) return false;
    setErrors({ [field]: error });
    focusTarget.current = field;
    return true;
  }

  return {
    errors,
    hasErrors: Object.keys(errors).length > 0,
    /** Attach to the form so that invalid fields can be focused. */
    formRef,
    validate,
    showServerError,
    clear: () => setErrors({}),
  };
}
