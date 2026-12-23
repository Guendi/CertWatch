import { Search, SlidersHorizontal } from "lucide-react";
import type { DomainFilter } from "@/types/domain";
import { useTranslation } from "@/hooks/use-translation";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { cn } from "@/lib/utils";

/** Order and labels of the status filters. */
const FILTERS: { value: DomainFilter; label: MessageKey }[] = [
  { value: "all", label: "domains.filter.all" },
  { value: "valid", label: "domains.filter.valid" },
  { value: "soon", label: "domains.filter.soon" },
  { value: "expired", label: "domains.filter.expired" },
  { value: "error", label: "domains.filter.error" },
];

export interface DomainToolbarProps {
  total: number;
  query: string;
  filter: DomainFilter;
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: DomainFilter) => void;
}

/** Controlled search and filter bar; the list state stays with the parent. */
export function DomainToolbar({
  total,
  query,
  filter,
  onQueryChange,
  onFilterChange,
}: DomainToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-3.75 px-6 pb-4.5 laptop:flex-col laptop:items-stretch mobile:px-3.5 mobile:pb-3.75">
      <StatusFilterGroup total={total} filter={filter} onFilterChange={onFilterChange} />
      <SearchInput query={query} onQueryChange={onQueryChange} />
    </div>
  );
}

type StatusFilterGroupProps = Pick<DomainToolbarProps, "total" | "filter" | "onFilterChange">;

/** Switchable status filters; the active filter is highlighted via a view transition. */
function StatusFilterGroup({ total, filter, onFilterChange }: StatusFilterGroupProps) {
  const t = useTranslation();
  return (
    <div
      className="flex items-center gap-0.75 mobile:overflow-auto"
      role="group"
      aria-label={t("domains.filterGroup")}
    >
      {FILTERS.map(({ value, label }) => {
        const active = filter === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            style={{ viewTransitionName: active ? "active-filter" : "none" }}
            onClick={() => onFilterChange(value)}
            className={cn(
              "relative rounded-md border-0 bg-transparent px-2.5 py-2 text-[10px] whitespace-nowrap text-[#8b948d] transition-none mobile:p-2 mobile:text-[9px]",
              active && "bg-[#eef3ee] font-semibold text-[#456c51]",
            )}
          >
            {t(label)}
            {value === "all" && <span className="ml-1.75 text-[9px]">{total}</span>}
          </button>
        );
      })}
    </div>
  );
}

type SearchInputProps = Pick<DomainToolbarProps, "query" | "onQueryChange">;

/** Free-text search across hostname and group. */
function SearchInput({ query, onQueryChange }: SearchInputProps) {
  const t = useTranslation();
  return (
    <div className="flex max-w-55 items-center gap-1.75 rounded-md border border-solid border-[#e6eae6] px-2.5 py-2 text-[#a0a9a1] focus-within:outline-2 focus-within:outline-[#adc4b2] laptop:max-w-none">
      <Search size={16} className="shrink-0" />
      <input
        aria-label={t("domains.searchLabel")}
        placeholder={t("domains.searchPlaceholder")}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        className="w-full min-w-0 border-0 bg-transparent text-[10px] text-ink outline-none placeholder:text-[#a0a9a1]"
      />
      <SlidersHorizontal
        size={15}
        className="box-content shrink-0 border-0 border-l border-solid border-line pl-1.5"
      />
    </div>
  );
}
