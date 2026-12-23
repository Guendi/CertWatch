"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { changeEmail } from "@/app/account/actions";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { Panel } from "@/components/ui/panel";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { changeEmailSchema } from "@/lib/schemas/auth";

export interface EmailFormProps {
  /** Current address as the default value. */
  email: string;
  onSuccess: (message: string) => void;
}

/**
 * Changes the email address; the current password confirms that the account owner is making the
 * change.
 */
export function EmailForm({ email: currentEmail, onSuccess }: EmailFormProps) {
  const [email, setEmail] = useState(currentEmail);
  const [currentPassword, setCurrentPassword] = useState("");
  const t = useTranslation();
  const { fields, error, pending, submit } = useActionForm(
    changeEmailSchema,
    changeEmail,
    (message) => {
      setCurrentPassword("");
      onSuccess(message);
    },
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit({ email, currentPassword });
  }

  return (
    <Panel aria-labelledby="account-email-title">
      <h2 id="account-email-title" className="m-0">
        {t("account.emailTitle")}
      </h2>
      <p className="text-sm text-muted">{t("account.emailDescription")}</p>
      <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
        <FieldErrorsProvider errors={fields.errors}>
          <fieldset disabled={pending} className="mx-0 mt-0 space-y-4 border-0 p-0">
            <TextField
              name="email"
              type="email"
              label={t("auth.emailLabel")}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <TextField
              name="currentPassword"
              type="password"
              label={t("account.currentPasswordLabel")}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </fieldset>
        </FieldErrorsProvider>
        <ErrorMessage message={error} className="mx-0" />
        <Button type="submit" disabled={pending}>
          <PendingIcon pending={pending} icon={Mail} />
          {pending ? t("common.saving") : t("account.emailSubmit")}
        </Button>
      </form>
    </Panel>
  );
}
