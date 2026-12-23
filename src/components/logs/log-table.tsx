import { useTranslation } from "@/hooks/use-translation";
import type { LogEntryData } from "@/lib/log-query";
import { formatLogActor, formatLogSource, formatLogTime } from "@/lib/log-display";
import { DeleteLogsButton } from "./delete-logs-button";

export interface LogTableProps {
  entries: LogEntryData[];
  pending: boolean;
  /** Reloads the list after an entry has been deleted. */
  onDeleted: () => Promise<void>;
}

/** Table of the log entries of a page; scrolls horizontally on narrow screens. */
export function LogTable({ entries, pending, onDeleted }: LogTableProps) {
  const t = useTranslation();
  return (
    <div aria-busy={pending} className="mt-5 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm [&_td]:p-3 [&_td]:align-top [&_th]:p-3 [&_tr]:border-0 [&_tr]:border-b [&_tr]:border-solid [&_tr]:border-line">
        <thead>
          <tr>
            <th>{t("logs.column.time")}</th>
            <th>{t("logs.column.status")}</th>
            <th>{t("logs.column.target")}</th>
            <th>{t("logs.column.event")}</th>
            <th>{t("logs.column.action")}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <LogRow key={entry.id} entry={entry} onDeleted={onDeleted} />
          ))}
        </tbody>
      </table>
      {!entries.length && <p className="py-6 text-muted">{t("logs.empty")}</p>}
    </div>
  );
}

interface LogRowProps {
  entry: LogEntryData;
  onDeleted: () => Promise<void>;
}

/** A log row: time, level and source, affected domain and user (otherwise IP) and the message. */
function LogRow({ entry, onDeleted }: LogRowProps) {
  const t = useTranslation();
  const failed = entry.level === "error";
  return (
    <tr>
      <td className="whitespace-nowrap">
        <time dateTime={entry.createdAt}>{formatLogTime(entry.createdAt, t)}</time>
      </td>
      <td>
        <span className={failed ? "font-semibold text-red-700" : "text-brand"}>
          {t(failed ? "logs.levelErrorBadge" : "logs.levelInfoBadge")}
        </span>
        <div>{formatLogSource(entry.source, t)}</div>
      </td>
      <td>
        <div>{entry.hostname ?? "—"}</div>
        <span className="text-muted">{formatLogActor(entry, t)}</span>
      </td>
      <td className="min-w-64">
        <div className="wrap-break-word whitespace-pre-wrap">{entry.message}</div>
        <small className="text-muted">{entry.event}</small>
      </td>
      <td>
        <DeleteLogsButton id={entry.id} onDeleted={onDeleted} />
      </td>
    </tr>
  );
}
