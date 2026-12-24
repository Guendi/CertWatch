"use client";

import { useState } from "react";
import type { Domain, DomainFilter } from "@/types/domain";
import { countDomainStatuses, filterDomains, getLastCheckedAt } from "@/lib/domain-display";
import { updateView } from "@/lib/view-transition";
import { useDomainActions } from "@/hooks/use-domain-actions";
import { useSyncedDomains } from "@/hooks/use-synced-domains";
import { useToast } from "@/hooks/use-toast";
import { CertificateNotice } from "@/components/dashboard/certificate-notice";
import { PageHeading } from "@/components/dashboard/page-heading";
import { StatsOverview } from "@/components/dashboard/stats-overview";
import { DomainDialogs, type DashboardDialog } from "@/components/domains/domain-dialogs";
import { DomainPanel } from "@/components/domains/domain-panel";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { Toast } from "@/components/ui/toast";

export interface DashboardProps {
  domains: Domain[];
  groups: string[];
  /** Preselected status filter, e.g. from a link on the overview. */
  initialFilter?: DomainFilter;
}

/** Coordinates list filters, dialogs and actions; rendering is left to subcomponents. */
export default function Dashboard({
  domains: serverDomains,
  groups,
  initialFilter = "all",
}: DashboardProps) {
  const domains = useSyncedDomains(serverDomains);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DomainFilter>(initialFilter);
  const [sortByExpiry, setSortByExpiry] = useState(false);
  const [dialog, setDialog] = useState<DashboardDialog | null>(null);
  const { toast, notify, dismiss } = useToast();
  const actions = useDomainActions(notify);

  // One shared point in time keeps key figures and table statuses consistent within a render.
  const now = Date.now();
  const lastCheckedAt = getLastCheckedAt(domains);

  /** Opens a fresh form without an old error message from the domain list. */
  function openAddDialog() {
    actions.clearMessage();
    setDialog({ kind: "add" });
  }

  return (
    <>
      <WorkspaceShell
        page="domains"
        domainCount={domains.length}
        onHelp={() => setDialog({ kind: "help" })}
      >
        <PageHeading onAddDomain={openAddDialog} />
        <StatsOverview
          total={domains.length}
          counts={countDomainStatuses(domains, now)}
          onFilterChange={(value) => updateView(() => setFilter(value))}
        />
        <DomainPanel
          domains={filterDomains(domains, query, filter, sortByExpiry, now)}
          total={domains.length}
          now={now}
          lastCheckedAt={lastCheckedAt}
          lastCheckSource={
            domains.find((domain) => domain.checkedAt === lastCheckedAt)?.checkSource
          }
          query={query}
          filter={filter}
          sortByExpiry={sortByExpiry}
          pending={actions.pending}
          refreshingId={actions.refreshingId}
          // While the form is open, the dialog is responsible for showing errors.
          message={dialog?.kind === "add" ? "" : actions.message}
          onQueryChange={setQuery}
          onFilterChange={setFilter}
          onToggleSort={() => updateView(() => setSortByExpiry((value) => !value))}
          onRefresh={actions.refresh}
          onDelete={(domain) => setDialog({ kind: "delete", domain })}
          onEdit={(domain) => setDialog({ kind: "edit", domain })}
          onAddDomain={openAddDialog}
        />
        <CertificateNotice />
      </WorkspaceShell>
      <DomainDialogs
        dialog={dialog}
        groups={groups}
        onClose={() => setDialog(null)}
        onSuccess={notify}
      />
      <Toast message={toast} onDismiss={dismiss} />
    </>
  );
}
