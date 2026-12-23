import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { FieldError, useFieldError } from "./field-error";

const inputStyle = "min-w-0 rounded border border-solid border-[#dfe5e0] bg-white p-2";

const selectStyle =
  "ui-select w-full min-w-0 cursor-pointer appearance-none rounded-[7px] border border-solid border-[#dfe5e0] bg-white py-2 pr-9 pl-3 text-sm text-ink shadow-[0_1px_2px_#243f2808] transition-[border-color,box-shadow] outline-none hover:border-[#c5d3c8] focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_#47745b26] disabled:cursor-not-allowed disabled:bg-[#f5f7f5] disabled:text-muted";

/** Error display option shared by the form fields. */
interface FieldErrorOption {
  /** Error message below the field; without it, the form's error for `name` applies. */
  error?: string;
}

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement>, FieldErrorOption {
  label: string;
}

/**
 * Labeled input with consistent spacing and native input attributes. The error message is placed
 * outside the label so that it does not become part of the field name.
 */
export function TextField({ label, error, className, ...props }: TextFieldProps) {
  const field = useFieldError(props.name, error, props["aria-describedby"]);
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label className="flex flex-col gap-1">
        {label}
        <input className={cn(inputStyle, className)} {...props} {...field.inputProps} />
      </label>
      <FieldError id={field.errorId} message={field.message} />
    </div>
  );
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

/**
 * Styled select based on the native element: keyboard, screen readers and mobile select lists keep
 * working. The open list is styled by `.ui-select` in globals.css, provided that the browser
 * supports `appearance: base-select`.
 */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <span className="relative flex min-w-0">
      <select className={cn(selectStyle, className)} {...props}>
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="ui-select-icon pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

export interface SelectFieldProps extends SelectProps, FieldErrorOption {
  label: string;
}

/** Labeled select; can hide its space completely for conditional form fields. */
export function SelectField({ label, hidden, error, ...props }: SelectFieldProps) {
  const field = useFieldError(props.name, error, props["aria-describedby"]);
  return (
    <div hidden={hidden} className={hidden ? "hidden" : "flex flex-col gap-1 text-sm"}>
      <label className="flex flex-col gap-1">
        {label}
        <Select {...props} {...field.inputProps} />
      </label>
      <FieldError id={field.errorId} message={field.message} />
    </div>
  );
}

export interface CheckboxFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type">, FieldErrorOption {
  label: ReactNode;
}

/** Reusable checkbox whose label is clickable as well. */
export function CheckboxField({ label, error, ...props }: CheckboxFieldProps) {
  const field = useFieldError(props.name, error, props["aria-describedby"]);
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label>
        <input type="checkbox" {...props} {...field.inputProps} /> {label}
      </label>
      <FieldError id={field.errorId} message={field.message} />
    </div>
  );
}

export interface SecretFieldProps {
  /** Base label, e.g. "SMTP password". */
  label: string;
  name: string;
  /** If a value is already stored, it is kept when the field is empty. */
  stored: boolean;
  /** Name of the checkbox that explicitly removes the stored value. */
  clearName: string;
  clearLabel: string;
}

/**
 * Password field for credentials that are never returned to the browser. An empty field keeps the
 * stored value; the additional checkbox removes it.
 */
export function SecretField({ label, name, stored, clearName, clearLabel }: SecretFieldProps) {
  const t = useTranslation();
  return (
    <>
      <TextField
        label={stored ? t("settings.secretUnchanged", { label }) : label}
        name={name}
        type="password"
        autoComplete="new-password"
      />
      {stored && <CheckboxField label={clearLabel} name={clearName} />}
    </>
  );
}
