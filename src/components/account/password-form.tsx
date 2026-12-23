"use client";

import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { changePassword } from "@/app/account/actions";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { NewPasswordFields } from "@/components/ui/new-password-fields";
import { Panel } from "@/components/ui/panel";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { changePasswordSchema } from "@/lib/schemas/auth";

export interface PasswordFormProps {
  onSuccess: (message: string) => void;
}

/** Changes the password with repeated entry; the current password confirms the account owner. */
export function PasswordForm({ onSuccess }: PasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const t = useTranslation();
  const { fields, error, pending, submit } = useActionForm(
    changePasswordSchema,
    changePassword,
    (message) => {
      setCurrentPassword("");
      setPassword("");
      setPasswordConfirm("");
      onSuccess(message);
    },
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit({ currentPassword, password, passwordConfirm });
  }

  return (
    <Panel aria-labelledby="account-password-title">
      <h2 id="account-password-title" className="m-0">
        {t("account.passwordTitle")}
      </h2>
      <p className="text-sm text-muted">{t("account.passwordDescription")}</p>
      <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
        <FieldErrorsProvider errors={fields.errors}>
          <fieldset disabled={pending} className="mx-0 mt-0 space-y-4 border-0 p-0">
            <TextField
              name="currentPassword"
              type="password"
              label={t("account.currentPasswordLabel")}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <NewPasswordFields
              label={t("account.newPasswordLabel")}
              password={password}
              passwordConfirm={passwordConfirm}
              onPasswordChange={setPassword}
              onPasswordConfirmChange={setPasswordConfirm}
            />
          </fieldset>
        </FieldErrorsProvider>
        <ErrorMessage message={error} className="mx-0" />
        <Button type="submit" disabled={pending}>
          <PendingIcon pending={pending} icon={KeyRound} />
          {pending ? t("common.saving") : t("account.passwordSubmit")}
        </Button>
      </form>
    </Panel>
  );
}
