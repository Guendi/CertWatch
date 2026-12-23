"use client";

import { useId, type ReactNode } from "react";
import { ArrowDown, ChevronDown, Server } from "lucide-react";
import type { Domain } from "@/types/domain";
import { groupDomains, type DomainGroup } from "@/lib/domain-display";
import { cn } from "@/lib/utils";
import { useToggleSet } from "@/hooks/use-toggle-set";
import { useTranslation } from "@/hooks/use-translation";
import { DomainRow, type DomainRowHandlers } from "./domain-row";

/** Number of columns; the group row spans all of them. */
const COLUMN_COUNT = 6;

/** Shared cell styles for header and rows; individual cells only add deviations. */
const tableStyle =
  "w-full min-w-240 table-fixed border-separate border-spacing-0 text-left whitespace-nowrap [&_td]:border-0 [&_td]:border-b [&_td]:border-solid [&_td]:border-[#f0f2ef] [&_td]:px-4 [&_td]:py-4.75 [&_td]:text-[11px] [&_td:first-child]:pl-6 [&_th]:bg-[#f9faf9] [&_th]:px-4 [&_th]:py-3.25 [&_th]:text-[8px] [&_th]:font-[550] [&_th]:tracking-[0.75px] [&_th]:text-[#959d96] [&_th:first-child]:pl-6";

export interface DomainTableProps extends DomainRowHandlers {
  domains: Domain[];
  now: number;
  pending: boolean;
  /** ID of the domain currently being checked; null/undefined means "all are being checked". */
  refreshingId?: string | null;
  sortByExpiry: boolean;
  onToggleSort: () => void;
}

/** Scrollable domain list with collapsible groups and a fixed table header. */
export function DomainTable({
  domains,
  now,
  pending,
  refreshingId,
  sortByExpiry,
  onToggleSort,
  ...handlers
}: DomainTableProps) {
  const collapsed = useToggleSet<string>();
  const accordionId = useId();
  const t = useTranslation();

  return (
    <div
      role="region"
      aria-label={t("domains.listLabel")}
      tabIndex={0}
      style={{ viewTransitionName: "domain-viewport", scrollbarGutter: "stable" }}
      className="max-h-123.5 overflow-auto overscroll-y-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#97b7a3] mobile:max-h-[min(418px,60dvh)]"
    >
      <table className={tableStyle}>
        <colgroup>
          <col />
          <col style={{ width: 160 }} />
          <col style={{ width: 145 }} />
          <col style={{ width: 120 }} />
          <col style={{ width: 150 }} />
          <col style={{ width: 120 }} />
        </colgroup>
        <DomainTableHead sortByExpiry={sortByExpiry} onToggleSort={onToggleSort} />
        {groupDomains(domains).map((group) => (
          <DomainGroupSection
            key={group.name}
            group={group}
            bodyId={`${accordionId}-${encodeURIComponent(group.name)}`}
            collapsed={collapsed.has(group.name)}
            onToggle={() => collapsed.toggle(group.name)}
          >
            {group.domains.map((domain) => (
              <DomainRow
                key={domain.id}
                domain={domain}
                now={now}
                pending={pending}
                refreshing={pending && (!refreshingId || refreshingId === domain.id)}
                {...handlers}
              />
            ))}
          </DomainGroupSection>
        ))}
      </table>
    </div>
  );
}

interface DomainTableHeadProps {
  sortByExpiry: boolean;
  onToggleSort: () => void;
}

/** Sticky table header; only the remaining lifetime is sortable. */
function DomainTableHead({ sortByExpiry, onToggleSort }: DomainTableHeadProps) {
  const t = useTranslation();
  return (
    <thead className="sticky top-0 z-2 border-0 border-y border-solid border-[#eef1ed] bg-[#f9faf9] shadow-[0_1px_0_#eef1ed]">
      <tr>
        <th scope="col">{t("domains.column.domain")}</th>
        <th scope="col">{t("domains.column.status")}</th>
        <th scope="col">{t("domains.column.issuer")}</th>
        <th scope="col">{t("domains.column.validUntil")}</th>
        <th scope="col" aria-sort={sortByExpiry ? "ascending" : "none"}>
          <button
            type="button"
            onClick={onToggleSort}
            className="flex items-center gap-1.25 border-0 bg-transparent p-0 font-[inherit] tracking-[inherit] text-inherit"
          >
            {t("domains.column.remaining")} <ArrowDown size={12} />
          </button>
        </th>
        <th scope="col">
          <span className="sr-only">{t("domains.column.actions")}</span>
        </th>
      </tr>
    </thead>
  );
}

interface DomainGroupSectionProps {
  group: DomainGroup;
  /** Unique ID of the row section for aria-controls. */
  bodyId: string;
  collapsed: boolean;
  onToggle: () => void;
  /** The domain rows of the group. */
  children: ReactNode;
}

/**
 * Group header as an accordion button with the group's rows below. Collapsed rows stay in the DOM
 * for the animation but are disabled for keyboard and screen readers.
 */
function DomainGroupSection({
  group,
  bodyId,
  collapsed,
  onToggle,
  children,
}: DomainGroupSectionProps) {
  const count = group.domains.length;
  const t = useTranslation();
  return (
    <>
      <tbody>
        <tr>
          <td colSpan={COLUMN_COUNT} className="bg-[#f0f5f0] py-0!">
            <button
              type="button"
              className="flex w-full items-center gap-2 border-0 bg-transparent py-3 text-left text-[12px] font-semibold text-[#456c51]"
              aria-expanded={!collapsed}
              aria-controls={bodyId}
              onClick={onToggle}
            >
              <ChevronDown
                size={16}
                className={cn(
                  "transition-transform duration-200 ease-out motion-reduce:transition-none",
                  collapsed && "-rotate-90",
                )}
              />
              <Server size={16} />
              <span>{group.name || t("domains.noGroup")}</span>
              <span className="ml-auto text-[10px] font-normal">
                {t("common.domainCount", { count })}
              </span>
            </button>
          </td>
        </tr>
      </tbody>
      <tbody
        id={bodyId}
        className="domain-group"
        data-collapsed={collapsed}
        aria-hidden={collapsed}
        inert={collapsed}
      >
        {children}
      </tbody>
    </>
  );
}
