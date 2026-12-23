"use client";

import type { FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import type { LogFilter } from "@/lib/log-display";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-fields";

const fieldClass = "rounded-lg border border-solid border-line bg-white px-3 py-2 text-sm";

export interface LogFilterFormProps {
  /** Active filter; the form restarts with these values on every change. */
  filter: LogFilter;
  pending: boolean;
  onSubmit: (filter: LogFilter) => void;
  onRefresh: () => void;
}

/** Search plus level and source filters; "Refresh" reloads the current page. */
export function LogFilterForm({ filter, pending, onSubmit, onRefresh }: LogFilterFormProps) {
  const t = useTranslation();
  /** Reads the form values and passes them on as the new filter. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSubmit({
      query: String(values.get("q") ?? ""),
      level: String(values.get("level") ?? ""),
      source: String(values.get("source") ?? ""),
    });
  }

  return (
    <form
      // A new key resets the uncontrolled fields, e.g. after going back or forward.
      key={`${filter.query}:${filter.level}:${filter.source}`}
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3"
    >
      <label className="grid gap-2 text-sm">
        {t("logs.search")}
        <input
          name="q"
          defaultValue={filter.query}
          placeholder={t("logs.searchPlaceholder")}
          className={fieldClass}
        />
      </label>
      <label className="grid gap-2 text-sm">
        {t("logs.level")}
        <Select name="level" defaultValue={filter.level} className="rounded-lg">
          <option value="">{t("logs.levelAll")}</option>
          <option value="error">{t("logs.levelError")}</option>
        </Select>
      </label>
      <label className="grid gap-2 text-sm">
        {t("logs.source")}
        <Select name="source" defaultValue={filter.source} className="rounded-lg">
          <option value="">{t("logs.sourceAll")}</option>
          <option value="manual">{t("source.manual")}</option>
          <option value="scheduler">{t("source.scheduler")}</option>
          <option value="system">{t("source.system")}</option>
        </Select>
      </label>
      <button className={fieldClass} type="submit" disabled={pending}>
        {t("logs.filter")}
      </button>
      <Button variant="secondary" disabled={pending} onClick={onRefresh}>
        <RefreshCw size={16} className={pending ? "animate-spin" : undefined} />
        {t("common.refresh")}
      </Button>
    </form>
  );
}
