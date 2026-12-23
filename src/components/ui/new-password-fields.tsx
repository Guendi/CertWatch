"use client";

import { useTranslation } from "@/hooks/use-translation";
import { PASSWORD_MIN_LENGTH } from "@/lib/schemas/auth";
import { TextField } from "./form-fields";

export interface NewPasswordFieldsProps {
  password: string;
  passwordConfirm: string;
  onPasswordChange: (value: string) => void;
  onPasswordConfirmChange: (value: string) => void;
  /** Label of the first field; "Password" by default. */
  label?: string;
  disabled?: boolean;
  /** Sets the focus to the first field when a dialog opens. */
  focusFirst?: boolean;
}

/**
 * New password with a length hint and repeated entry to catch typos; the fields are named
 * `password` and `passwordConfirm`.
 */
export function NewPasswordFields({
  password,
  passwordConfirm,
  onPasswordChange,
  onPasswordConfirmChange,
  label,
  disabled,
  focusFirst,
}: NewPasswordFieldsProps) {
  const t = useTranslation();
  return (
    <>
      <div className="space-y-1.5">
        <TextField
          data-autofocus={focusFirst ? true : undefined}
          name="password"
          type="password"
          label={label ?? t("auth.passwordLabel")}
          autoComplete="new-password"
          value={password}
          disabled={disabled}
          onChange={(event) => onPasswordChange(event.target.value)}
        />
        <small className="block text-[11px] text-muted">
          {t("auth.passwordHint", { min: PASSWORD_MIN_LENGTH })}
        </small>
      </div>
      <TextField
        name="passwordConfirm"
        type="password"
        label={t("auth.passwordConfirmLabel")}
        autoComplete="new-password"
        value={passwordConfirm}
        disabled={disabled}
        onChange={(event) => onPasswordConfirmChange(event.target.value)}
      />
    </>
  );
}
