import { useTranslation } from "@/hooks/use-translation";
import type { DomainFilter, StatusCounts } from "@/types/domain";
import { getDomainStatCards } from "./domain-stat-cards";
import { StatCard } from "./stat-card";
import { StatGrid } from "./stat-grid";

export interface StatsOverviewProps {
  total: number;
  counts: StatusCounts;
  onFilterChange: (filter: DomainFilter) => void;
}

/** Shows the four key figures of the domain list; a click sets the matching list filter. */
export function StatsOverview({ total, counts, onFilterChange }: StatsOverviewProps) {
  const t = useTranslation();
  return (
    <StatGrid label={t("stats.certificates")}>
      {getDomainStatCards(total, counts, t).map(({ filter, ...card }) => (
        <StatCard key={filter} {...card} onClick={() => onFilterChange(filter)} />
      ))}
    </StatGrid>
  );
}
