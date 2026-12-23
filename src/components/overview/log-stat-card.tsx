import { ScrollText } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { getTranslator } from "@/lib/i18n/server";
import { PAGE_PATHS } from "@/lib/workspace-pages";

export interface LogStatCardProps {
  total: number;
  errors: number;
}

/** Number of stored log entries; errors color the card as a hint. */
export async function LogStatCard({ total, errors }: LogStatCardProps) {
  const t = await getTranslator();
  return (
    <StatCard
      href={PAGE_PATHS.logs}
      title={t("page.logs")}
      value={total}
      icon={ScrollText}
      tone={errors ? "expired" : "total"}
      caption={t("stats.logs.caption", { errors })}
    />
  );
}
