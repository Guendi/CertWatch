"use client";

import { createContext, useContext, useId, type ReactNode } from "react";
import type { FieldErrors } from "@/lib/validation";

const FieldErrorsContext = createContext<FieldErrors>({});

export interface FieldErrorsProviderProps {
  errors: FieldErrors;
  children: ReactNode;
}

/**
 * Provides the field errors of a form. Form fields find their error via their `name` attribute, so
 * that errors do not have to be passed through all subcomponents.
 */
export function FieldErrorsProvider({ errors, children }: FieldErrorsProviderProps) {
  return <FieldErrorsContext.Provider value={errors}>{children}</FieldErrorsContext.Provider>;
}

/**
 * Error of a field plus attributes for the input element: `aria-invalid` and a description extended
 * by the error message. An explicitly passed error takes precedence.
 */
export function useFieldError(name?: string, error?: string, describedBy?: string) {
  const errors = useContext(FieldErrorsContext);
  const errorId = useId();
  const message = error ?? (name ? errors[name] : undefined);
  const inputProps = message
    ? {
        "aria-invalid": true as const,
        "aria-describedby": [describedBy, errorId].filter(Boolean).join(" "),
      }
    : {};
  return { message, errorId, inputProps };
}

export interface FieldErrorProps {
  /** Target of `aria-describedby` of the related field. */
  id: string;
  /** Without a message nothing is shown. */
  message?: string;
}

/** Error message directly below a form field; read aloud via the field's description. */
export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <small id={id} className="text-[11px] leading-[1.6] text-[#b46f61]">
      {message}
    </small>
  );
}
