import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { countUsers } from "@/lib/data/users";
import { getTranslator } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Sign-in page; as long as there are no accounts, the initial setup comes first. */
export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  if ((await countUsers()) === 0) redirect("/setup");
  const t = await getTranslator();
  return (
    <AuthCard title={t("auth.loginTitle")} description={t("auth.loginDescription")}>
      <LoginForm />
    </AuthCard>
  );
}
