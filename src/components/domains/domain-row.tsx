import { ArrowUpRight, Globe2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import type { Domain } from "@/types/domain";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { translateStoredText } from "@/lib/i18n/translate";
import {
  formatCheckSource,
  formatDate,
  getCertificateStatus,
  getRemainingDays,
} from "@/lib/domain-display";
import { IconButton } from "@/components/ui/button";
import { CertificateStatusBadge } from "./certificate-status";
import { RemainingLifetime } from "./remaining-lifetime";

/** Actions per domain row; passed down from the panel through the table to the row. */
export interface DomainRowHandlers {
  onRefresh: (id: string) => void;
  onDelete: (domain: Domain) => void;
  onEdit: (domain: Domain) => void;
}

export interface DomainRowProps extends DomainRowHandlers {
  domain: Domain;
  /** Point in time shared by all rows for a consistent status calculation. */
  now: number;
  /** Any list action is running; all row actions are disabled. */
  pending: boolean;
  /** This row is currently being checked; the check icon spins. */
  refreshing: boolean;
}

/** A domain row with certificate information and three delegated actions. */
export function DomainRow({ domain, now, pending, refreshing, ...handlers }: DomainRowProps) {
  const t = useTranslation();
  const status = getCertificateStatus(domain, now);

  return (
    <tr>
      <DomainCell>
        <DomainName domain={domain} />
      </DomainCell>
      <DomainCell>
        <CertificateStatusBadge status={status} error={domain.error} />
      </DomainCell>
      <DomainCell className="max-w-41.25 overflow-hidden text-ellipsis text-[#8b958c]">
        {domain.issuer ? translateStoredText(domain.issuer, t) : "—"}
      </DomainCell>
      <DomainCell className="text-[10px]! text-[#69776b]">
        {formatDate(domain.validUntil, t)}
      </DomainCell>
      <DomainCell>
        <RemainingLifetime days={getRemainingDays(domain, now)} status={status} />
      </DomainCell>
      <DomainCell>
        <DomainRowActions domain={domain} pending={pending} refreshing={refreshing} {...handlers} />
      </DomainCell>
    </tr>
  );
}

interface DomainCellProps {
  children: ReactNode;
  className?: string;
}

/** Animates the cell content while the shared table columns are preserved. */
function DomainCell({ children, className }: DomainCellProps) {
  return (
    <td className={className}>
      <div className="domain-cell-collapse">
        <div className="domain-cell-content">{children}</div>
      </div>
    </td>
  );
}

interface DomainNameProps {
  domain: Domain;
}

/** Icon, linked hostname and the time and source of the last check. */
function DomainName({ domain }: DomainNameProps) {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-2.75">
      <span className="grid h-9 w-8.5 place-items-center rounded-lg border border-solid border-[#e8ece7] bg-[#fafbf9] text-[#89988a]">
        <Globe2 size={19} />
      </span>
      <div className="min-w-0">
        <a
          href={`https://${domain.hostname}`}
          target="_blank"
          rel="noreferrer"
          title={domain.hostname}
          className="group flex items-center gap-2 text-[12px] font-[550]"
        >
          <span className="truncate">{domain.hostname}</span>
          <ArrowUpRight size={12} className="text-[#a9b2a9] opacity-0 group-hover:opacity-100" />
        </a>
        <small
          title={domain.checkedAt ?? undefined}
          className="mt-1.25 block text-[9px] text-[#a3aaa3]"
        >
          {domain.checkedAt
            ? t("domains.checkedAt", {
                date: formatDate(domain.checkedAt, t),
                source: formatCheckSource(domain.checkSource, t),
              })
            : t("domains.notChecked")}
        </small>
      </div>
    </div>
  );
}

interface DomainRowActionsProps extends DomainRowHandlers {
  domain: Domain;
  pending: boolean;
  refreshing: boolean;
}

/** Edit, check again and delete; the labels include the hostname for screen readers. */
function DomainRowActions({
  domain,
  pending,
  refreshing,
  onRefresh,
  onDelete,
  onEdit,
}: DomainRowActionsProps) {
  const t = useTranslation();
  const can = useCan();
  const hostname = domain.hostname;
  return (
    <div className="flex gap-1.75">
      {can("domains.manage") && (
        <IconButton
          label={t("domains.edit", { hostname })}
          title={t("domains.editTitle")}
          disabled={pending}
          onClick={() => onEdit(domain)}
        >
          <Pencil size={15} />
        </IconButton>
      )}
      {can("domains.check") && (
        <IconButton
          label={t("domains.recheck", { hostname })}
          title={t("domains.recheckTitle")}
          disabled={pending}
          onClick={() => onRefresh(domain.id)}
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : undefined} />
        </IconButton>
      )}
      {can("domains.manage") && (
        <IconButton
          label={t("domains.delete", { hostname })}
          title={t("domains.deleteTitle")}
          disabled={pending}
          onClick={() => onDelete(domain)}
        >
          <Trash2 size={15} />
        </IconButton>
      )}
    </div>
  );
}
