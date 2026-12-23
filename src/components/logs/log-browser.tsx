"use client";

import { useLogPage } from "@/hooks/use-log-page";
import { logPageHref, type LogFilter } from "@/lib/log-display";
import type { LogPageData } from "@/lib/log-query";
import { Panel } from "@/components/ui/panel";
import { LogControls } from "./log-controls";
import { LogFilterForm } from "./log-filter-form";
import { LogPagination } from "./log-pagination";
import { LogTable } from "./log-table";

export interface LogBrowserProps {
  /** First page, loaded on the server. */
  initial: LogPageData;
  /** Stored retention period in days. */
  days: number;
}

/**
 * Log view with management, filters, table and pagination. Paging and filtering only reload the
 * list; the management fields keep their unsaved input.
 */
export function LogBrowser({ initial, days }: LogBrowserProps) {
  const { data, pending, error, load } = useLogPage(initial);
  const filter: LogFilter = { query: data.query, level: data.level, source: data.source };

  /** Reloads the current page, e.g. after a deletion; replaces the history entry. */
  const reload = () => load(logPageHref(filter, data.page), "replace");

  return (
    <>
      <LogControls days={days} onDeleted={reload} />
      <Panel className="mt-6 border-line">
        <LogFilterForm
          filter={filter}
          pending={pending}
          onSubmit={(next) => void load(logPageHref(next, 1), "push")}
          onRefresh={() => void reload()}
        />
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <LogTable entries={data.entries} pending={pending} onDeleted={reload} />
        <LogPagination
          page={data.page}
          count={data.count}
          pending={pending}
          onNavigate={(page) => void load(logPageHref(filter, page), "push")}
        />
      </Panel>
    </>
  );
}
