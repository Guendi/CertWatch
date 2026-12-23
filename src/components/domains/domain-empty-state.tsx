import { Plus } from "lucide-react";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { Button } from "@/components/ui/button";
import { DomainIcon } from "@/components/ui/domain-icon";

/** Text keys per state: empty database or search without matches. */
const COPY = {
  empty: { title: "domains.emptyTitle", text: "domains.emptyText" },
  filtered: { title: "domains.emptyFilteredTitle", text: "domains.emptyFilteredText" },
} satisfies Record<string, Record<string, MessageKey>>;

export interface DomainEmptyStateProps {
  /** true: there are domains, but none matches the search or filter. */
  hasDomains: boolean;
  onAddDomain: () => void;
}

/** Distinguishes between an empty database and a search without matches. */
export function DomainEmptyState({ hasDomains, onAddDomain }: DomainEmptyStateProps) {
  const t = useTranslation();
  const can = useCan();
  const copy = hasDomains ? COPY.filtered : COPY.empty;
  return (
    <div className="px-5 pt-12.75 pb-13.5 text-center wide:py-18.75 mobile:py-10">
      <DomainIcon showPlus />
      <h3 className="mt-5.25 mb-2.25 font-heading text-[16px] font-bold">{t(copy.title)}</h3>
      <p className="mx-auto mt-0 mb-5.5 max-w-85 text-[11px] leading-[1.8] text-[#939d94]">
        {t(copy.text)}
      </p>
      {!hasDomains && can("domains.manage") && (
        <Button onClick={onAddDomain} className="text-[10px]">
          <Plus size={16} /> {t("domains.emptyAction")}
        </Button>
      )}
    </div>
  );
}
