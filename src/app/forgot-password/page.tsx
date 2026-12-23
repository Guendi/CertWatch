import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { BackToLoginLink } from "@/components/auth/back-to-login-link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { getCurrentUser } from "@/lib/auth";
import { getTranslator } from "@/lib/i18n/server";
import { isPasswordResetAvailable } from "@/lib/password-reset";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** "Forgot password": requests a reset link by email. */
export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/");
  const [t, available] = await Promise.all([getTranslator(), isPasswordResetAvailable()]);
  return (
    <AuthCard
      title={t("passwordReset.title")}
      description={available ? t("passwordReset.description") : undefined}
    >
      {available ? (
        <ForgotPasswordForm />
      ) : (
        <ActionFeedback message={t("passwordReset.unavailable")} pending={false} failed />
      )}
      <BackToLoginLink />
    </AuthCard>
  );
}
