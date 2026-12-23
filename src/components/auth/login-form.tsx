"use client";

import { useState, useTransition, type FormEvent } from "react";
import { LogIn } from "lucide-react";
import Link from "next/link";
import { login } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { TextField } from "@/components/ui/form-fields";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import { loginSchema } from "@/lib/schemas/auth";

/** Sign-in form; on success the server action redirects to the start page. */
export function LoginForm() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();

  /**
   * Validates in the browser and signs in via the server action; errors stay visible on the form.
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!fields.validate(loginSchema, { identifier, password })) return;
    startTransition(async () => {
      const result = await login({ identifier, password });
      if (result?.error && !fields.showServerError(result)) setError(result.error);
    });
  }

  return (
    <form ref={fields.formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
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
          <TextField
            name="password"
            type="password"
            label={t("auth.passwordLabel")}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </fieldset>
      </FieldErrorsProvider>
      <ErrorMessage message={error} className="mx-0" />
      <Button type="submit" disabled={pending} className="w-full">
        <PendingIcon pending={pending} icon={LogIn} />
        {pending ? t("auth.loggingIn") : t("auth.loginSubmit")}
      </Button>
      <p className="m-0 text-center text-sm">
        <Link href="/forgot-password" className="text-brand hover:underline">
          {t("auth.forgotLink")}
        </Link>
      </p>
    </form>
  );
}
