import { Check, Mail, X } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { getTranslator } from "@/lib/i18n/server";
import { PAGE_PATHS } from "@/lib/workspace-pages";

export interface MailStatCardProps {
  /** Result of isMailConfigured: required fields are present; no test email is sent. */
  configured: boolean;
}

/** Shows with a check mark or a cross whether email delivery is fully configured. */
export async function MailStatCard({ configured }: MailStatCardProps) {
  const t = await getTranslator();
  const StatusIcon = configured ? Check : X;
  return (
    <StatCard
      href={PAGE_PATHS.mail}
      title={t("stats.mail.title")}
      value={
        <>
          <StatusIcon size={22} strokeWidth={2.5} aria-hidden="true" />
          {configured ? t("stats.mail.configured") : t("stats.mail.notConfigured")}
        </>
      }
      icon={Mail}
      tone={configured ? "valid" : "expired"}
      caption={
        configured ? t("stats.mail.configuredCaption") : t("stats.mail.notConfiguredCaption")
      }
    />
  );
}
