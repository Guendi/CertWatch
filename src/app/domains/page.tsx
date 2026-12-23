import { requireUser } from "@/lib/auth";
import { loadDomains } from "@/lib/data/domains";
import { listGroupNames } from "@/lib/data/groups";
import { parseDomainFilter } from "@/lib/domain-display";
import Dashboard from "./dashboard";
import type { SearchParamsPageProps } from "@/types/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Loads domains and groups on the server for the domain list. */
export default async function DomainsPage({ searchParams }: SearchParamsPageProps) {
  await requireUser();
  const [domains, groups, params] = await Promise.all([
    loadDomains(),
    listGroupNames(),
    searchParams,
  ]);
  // A filter from the URL (e.g. from an overview card) determines the initial view.
  const filter = parseDomainFilter(params.filter);
  return (
    <Dashboard
      // New key when the filter changes: the list restarts with the linked filter.
      key={filter}
      initialFilter={filter}
      groups={groups}
      domains={domains}
    />
  );
}
