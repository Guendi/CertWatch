"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { requestPasswordReset } from "@/app/password-reset-actions";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { forgotPasswordSchema } from "@/lib/schemas/auth";

/** Requests the reset link; the response is always the same, even for unknown accounts. */
export function ForgotPasswordForm() {
  const [identifier, setIdentifier] = useState("");
  const [message, setMessage] = useState("");
  const t = useTranslation();
  const { fields, error, pending, submit } = useActionForm(
    forgotPasswordSchema,
    requestPasswordReset,
    setMessage,
  );

  if (message) return <ActionFeedback message={message} pending={false} failed={false} />;

  return (
    <form
      ref={fields.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit({ identifier });
      }}
      className="mt-6 space-y-4"
    >
      <FieldErrorsProvider errors={fields.errors}>
        <fieldset disabled={pending} className="mx-0 mt-0 space-y-4 border-0 p-0">
          <TextField
            name="identifier"
            label={t("auth.identifierLabel")}
            autoComplete="username"
            autoFocus
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
          />
        </fieldset>
      </FieldErrorsProvider>
      <ErrorMessage message={error} className="mx-0" />
      <Button type="submit" disabled={pending} className="w-full">
        <PendingIcon pending={pending} icon={Mail} />
        {pending ? t("passwordReset.sending") : t("passwordReset.submit")}
      </Button>
    </form>
  );
}
