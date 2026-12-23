import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { BackToLoginLink } from "@/components/auth/back-to-login-link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { getCurrentUser } from "@/lib/auth";
import { getTranslator } from "@/lib/i18n/server";
import { isResetLinkValid } from "@/lib/password-reset";
import type { SearchParamsPageProps } from "@/types/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The token is part of the address; without a referrer it never reaches another site. */
export const metadata: Metadata = { referrer: "no-referrer" };

/** Target of the link from the email: set a new password while the link is valid. */
export default async function ResetPasswordPage({ searchParams }: SearchParamsPageProps) {
  if (await getCurrentUser()) redirect("/");
  const { token } = await searchParams;
  const link = typeof token === "string" ? token : undefined;
  const [t, valid] = await Promise.all([getTranslator(), isResetLinkValid(link)]);
  if (!link || !valid)
    return (
      <AuthCard title={t("passwordReset.invalidTitle")} description="">
        <ActionFeedback message={t("passwordReset.invalidToken")} pending={false} failed />
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="text-brand hover:underline">
            {t("passwordReset.requestNew")}
          </Link>
        </p>
        <BackToLoginLink />
      </AuthCard>
    );
  return (
    <AuthCard
      title={t("passwordReset.resetTitle")}
      description={t("passwordReset.resetDescription")}
    >
      <ResetPasswordForm token={link} loginLink={<BackToLoginLink />} />
    </AuthCard>
  );
}
