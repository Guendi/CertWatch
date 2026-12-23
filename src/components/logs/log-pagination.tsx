import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { LOG_PAGE_SIZE, LOG_TIME_ZONE, logPageCount } from "@/lib/log-display";

const enabledClass =
  "inline-flex min-w-25 items-center justify-center gap-2 rounded-lg border border-solid border-line bg-white px-3 py-2.5 text-xs font-semibold text-brand transition-colors hover:border-brand hover:bg-[#f0f4f1]";
const disabledClass =
  "inline-flex min-w-25 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-solid border-line bg-canvas px-3 py-2.5 text-xs font-semibold text-muted opacity-60";

export interface LogPaginationProps {
  page: number;
  /** Total number of entries for the current filter. */
  count: number;
  pending: boolean;
  onNavigate: (page: number) => void;
}

/** Number of matches plus previous/next with the page number. */
export function LogPagination({ page, count, pending, onNavigate }: LogPaginationProps) {
  const t = useTranslation();
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs">
      <span className="text-muted">{t("logs.summary", { count, timeZone: LOG_TIME_ZONE })}</span>
      <nav aria-label={t("logs.pages")} className="ml-auto flex items-center gap-2">
        <PageButton enabled={page > 1} pending={pending} onClick={() => onNavigate(page - 1)}>
          <ChevronLeft size={16} aria-hidden="true" /> {t("logs.previous")}
        </PageButton>
        <span className="px-2 font-medium whitespace-nowrap text-ink" aria-live="polite">
          {page} / {logPageCount(count)}
        </span>
        <PageButton
          enabled={page * LOG_PAGE_SIZE < count}
          pending={pending}
          onClick={() => onNavigate(page + 1)}
        >
          {t("logs.next")} <ChevronRight size={16} aria-hidden="true" />
        </PageButton>
      </nav>
    </div>
  );
}

interface PageButtonProps {
  /** Without a target page, a disabled placeholder is shown instead of a button. */
  enabled: boolean;
  pending: boolean;
  onClick: () => void;
  children: ReactNode;
}

/**
 * Moves one page on. At the end of the list, a non-focusable placeholder of the same size appears
 * so that the bar does not jump.
 */
function PageButton({ enabled, pending, onClick, children }: PageButtonProps) {
  if (!enabled)
    return (
      <span aria-disabled="true" className={disabledClass}>
        {children}
      </span>
    );
  return (
    <button type="button" disabled={pending} onClick={onClick} className={enabledClass}>
      {children}
    </button>
  );
}
