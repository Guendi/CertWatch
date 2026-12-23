import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { SetupForm } from "@/components/auth/setup-form";
import { getCurrentUser } from "@/lib/auth";
import { countUsers } from "@/lib/data/users";
import { getTranslator } from "@/lib/i18n/server";
import { announceSetupCode } from "@/lib/setup-code";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Initial setup: only while no user exists; afterwards administrators manage the accounts. */
export default async function SetupPage() {
  if (await getCurrentUser()) redirect("/");
  if ((await countUsers()) > 0) redirect("/login");
  announceSetupCode();
  const t = await getTranslator();
  return (
    <AuthCard title={t("setup.title")} description={t("setup.description")}>
      <SetupForm />
    </AuthCard>
  );
}
