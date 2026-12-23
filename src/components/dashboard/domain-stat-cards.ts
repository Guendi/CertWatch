import { Activity, Globe2, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Translator } from "@/lib/i18n/translate";
import type { DomainFilter, StatusCounts } from "@/types/domain";
import type { StatCardData } from "./stat-card";

/** Card data plus the list filter that a click on the card sets. */
export interface DomainStatCard extends StatCardData {
  filter: DomainFilter;
}

/**
 * Defines the four certificate key figures once for the domain list and the overview. The
 * translator is passed in because the overview, being a server component, cannot use hooks.
 */
export function getDomainStatCards(
  total: number,
  counts: StatusCounts,
  t: Translator,
): DomainStatCard[] {
  return [
    {
      title: t("stats.total.title"),
      value: total,
      icon: Globe2,
      tone: "total",
      caption: t("stats.total.caption"),
      filter: "all",
    },
    {
      title: t("stats.valid.title"),
      value: counts.valid,
      icon: ShieldCheck,
      tone: "valid",
      caption: t("stats.valid.caption"),
      filter: "valid",
    },
    {
      title: t("stats.soon.title"),
      value: counts.soon,
      icon: Activity,
      tone: "soon",
      caption: t("stats.soon.caption"),
      filter: "soon",
    },
    {
      title: t("stats.action.title"),
      value: counts.expired + counts.error,
      icon: ShieldAlert,
      tone: "expired",
      caption: t("stats.action.caption", { expired: counts.expired, error: counts.error }),
      // Without expired certificates, the card leads to the domains that could not be checked.
      filter: counts.expired ? "expired" : "error",
    },
  ];
}
