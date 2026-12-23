"use client";

import { useState, type ReactNode } from "react";
import { KeyRound } from "lucide-react";
import { resetPassword } from "@/app/password-reset-actions";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { NewPasswordFields } from "@/components/ui/new-password-fields";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { resetPasswordSchema } from "@/lib/schemas/auth";

export interface ResetPasswordFormProps {
  /** Token from the link in the email; the page has already checked its validity. */
  token: string;
  /** Link back to the sign-in page, shown by the page after success. */
  loginLink: ReactNode;
}

/** Sets a new password using the link from the email; the user signs in afterwards. */
export function ResetPasswordForm({ token, loginLink }: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [message, setMessage] = useState("");
  const t = useTranslation();
  const { fields, error, pending, submit } = useActionForm(
    resetPasswordSchema,
    resetPassword,
    setMessage,
  );

  if (message)
    return (
      <>
        <ActionFeedback message={message} pending={false} failed={false} />
        {loginLink}
      </>
    );

  return (
    <form
      ref={fields.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit({ token, password, passwordConfirm });
      }}
      className="mt-6 space-y-4"
    >
      <FieldErrorsProvider errors={fields.errors}>
        <fieldset disabled={pending} className="mx-0 mt-0 space-y-4 border-0 p-0">
          <NewPasswordFields
            focusFirst
            label={t("account.newPasswordLabel")}
            password={password}
            passwordConfirm={passwordConfirm}
            onPasswordChange={setPassword}
            onPasswordConfirmChange={setPasswordConfirm}
          />
        </fieldset>
      </FieldErrorsProvider>
      <ErrorMessage message={error} className="mx-0" />
      <Button type="submit" disabled={pending} className="w-full">
        <PendingIcon pending={pending} icon={KeyRound} />
        {pending ? t("common.saving") : t("passwordReset.resetSubmit")}
      </Button>
    </form>
  );
}
