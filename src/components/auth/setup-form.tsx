"use client";

import { useState, useTransition, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { registerFirstAdmin } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { NewPasswordFields } from "@/components/ui/new-password-fields";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import { setupSchema } from "@/lib/schemas/auth";

/** Initial setup form: creates the first administrator and signs them in. */
export function SetupForm() {
  const [setupCode, setSetupCode] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();

  /**
   * Validates in the browser and creates the account via the server action; errors stay visible.
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const input = { setupCode, username, email, password, passwordConfirm };
    if (!fields.validate(setupSchema, input)) return;
    startTransition(async () => {
      const result = await registerFirstAdmin(input);
      if (result?.error && !fields.showServerError(result)) setError(result.error);
    });
  }

  return (
    <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
      <FieldErrorsProvider errors={fields.errors}>
        <fieldset disabled={pending} className="mx-0 mt-0 space-y-4 border-0 p-0">
          <TextField
            name="setupCode"
            label={t("setup.codeLabel")}
            autoComplete="off"
            autoFocus
            value={setupCode}
            onChange={(event) => setSetupCode(event.target.value)}
          />
          <TextField
            name="username"
            label={t("auth.usernameLabel")}
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <TextField
            name="email"
            type="email"
            label={t("auth.emailLabel")}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <NewPasswordFields
            password={password}
            passwordConfirm={passwordConfirm}
            onPasswordChange={setPassword}
            onPasswordConfirmChange={setPasswordConfirm}
          />
        </fieldset>
      </FieldErrorsProvider>
      <ErrorMessage message={error} className="mx-0" />
      <Button type="submit" disabled={pending} className="w-full">
        <PendingIcon pending={pending} icon={UserPlus} />
        {pending ? t("setup.submitting") : t("setup.submit")}
      </Button>
    </form>
  );
}
