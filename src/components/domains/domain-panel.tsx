import { RefreshCw } from "lucide-react";
import type { Domain, DomainFilter } from "@/types/domain";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { describeLastCheck } from "@/lib/domain-display";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { StatusDot } from "@/components/ui/status-dot";
import type { DomainRowHandlers } from "./domain-row";
import { DomainEmptyState } from "./domain-empty-state";
import { DomainTable } from "./domain-table";
import { DomainToolbar } from "./domain-toolbar";

export interface DomainPanelProps extends DomainRowHandlers {
  /** Domains, already filtered and sorted. */
  domains: Domain[];
  /** Number of all domains, regardless of the filter. */
  total: number;
  now: number;
  lastCheckedAt: string | null;
  lastCheckSource?: string | null;
  query: string;
  filter: DomainFilter;
  sortByExpiry: boolean;
  pending: boolean;
  refreshingId?: string | null;
  /** Error message of the last list action. */
  message: string;
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: DomainFilter) => void;
  onToggleSort: () => void;
  /** Without an ID, all domains are checked. */
  onRefresh: (id?: string) => void;
  onAddDomain: () => void;
}

/** Combines heading, filters, table and time of the last check into the domain overview. */
export function DomainPanel({
  domains,
  total,
  now,
  lastCheckedAt,
  lastCheckSource,
  query,
  filter,
  sortByExpiry,
  pending,
  refreshingId,
  message,
  onQueryChange,
  onFilterChange,
  onToggleSort,
  onRefresh,
  onDelete,
  onEdit,
  onAddDomain,
}: DomainPanelProps) {
  const t = useTranslation();
  return (
    <section
      id="domain-list"
      tabIndex={-1}
      className="overflow-hidden rounded-[11px] border border-solid border-line bg-white shadow-[0_3px_5px_#1a301a02]"
    >
      <DomainPanelHeader
        total={total}
        // Spins only for "Check all", not when a single row is checked.
        refreshingAll={pending && !refreshingId}
        disabled={pending || !total}
        onRefreshAll={() => onRefresh()}
      />
      <DomainToolbar
        total={total}
        query={query}
        filter={filter}
        onQueryChange={onQueryChange}
        onFilterChange={onFilterChange}
      />
      <ErrorMessage message={message} />
      <DomainTable
        domains={domains}
        now={now}
        pending={pending}
        refreshingId={refreshingId}
        sortByExpiry={sortByExpiry}
        onToggleSort={onToggleSort}
        onRefresh={onRefresh}
        onDelete={onDelete}
        onEdit={onEdit}
      />
      {!domains.length && <DomainEmptyState hasDomains={total > 0} onAddDomain={onAddDomain} />}
      <DomainPanelFooter
        visible={domains.length}
        total={total}
        lastCheck={describeLastCheck(lastCheckedAt, lastCheckSource, t)}
      />
    </section>
  );
}

interface DomainPanelHeaderProps {
  total: number;
  refreshingAll: boolean;
  disabled: boolean;
  onRefreshAll: () => void;
}

/** Heading with the count and the "Check all" action. */
function DomainPanelHeader({
  total,
  refreshingAll,
  disabled,
  onRefreshAll,
}: DomainPanelHeaderProps) {
  const t = useTranslation();
  const can = useCan();
  return (
    <div className="flex items-center justify-between gap-3.75 px-6 py-6.25 mobile:px-4 mobile:py-5">
      <div>
        <h2>
          {t("domains.title")}{" "}
          <span className="ml-1.75 rounded-[5px] border border-solid border-[#e6ece5] bg-[#f0f3ef] px-1.5 py-0.5 align-middle font-sans text-[10px] text-[#71846f]">
            {total}
          </span>
        </h2>
        <p className="mt-2 mb-0 text-[11px] text-[#969d98] mobile:max-w-52.5 mobile:text-[10px] mobile:leading-[1.6]">
          {t("domains.subtitle")}
        </p>
      </div>
      {can("domains.check") && (
        <Button
          variant="secondary"
          disabled={disabled}
          onClick={onRefreshAll}
          className="mobile:gap-0 mobile:p-2.25 mobile:text-[0px]"
        >
          <RefreshCw size={15} className={refreshingAll ? "animate-spin" : undefined} />{" "}
          {t("domains.checkAll")}
        </Button>
      )}
    </div>
  );
}

interface DomainPanelFooterProps {
  visible: number;
  total: number;
  /** Ready-to-display text for the time of the last check. */
  lastCheck: string;
}

/** Footer with the number of matches and the time of the last check. */
function DomainPanelFooter({ visible, total, lastCheck }: DomainPanelFooterProps) {
  const t = useTranslation();
  return (
    <div className="flex justify-between border-0 border-t border-solid border-[#edf0eb] px-6 py-3.75 text-[9px] text-[#9fa69f] mobile:gap-3.75 mobile:p-3.25 mobile:text-[8px]">
      <span>{t("domains.visibleCount", { visible, total })}</span>
      <span className="flex items-center gap-1.5">
        <StatusDot className="size-1.25" />
        {lastCheck}
      </span>
    </div>
  );
}
