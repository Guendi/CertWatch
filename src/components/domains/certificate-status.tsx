import type { CertificateStatus } from "@/types/domain";
import { useTranslation } from "@/hooks/use-translation";
import { STATUS_LABEL_KEYS } from "@/lib/domain-display";
import { translateStoredText } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { StatusDot } from "@/components/ui/status-dot";

const badgeColors: Record<CertificateStatus, string> = {
  valid: "bg-[#edf5ef] text-[#66896a]",
  soon: "bg-[#fbf4e6] text-[#b2914f]",
  expired: "bg-[#fbefed] text-[#be8179]",
  error: "bg-[#fbefed] text-[#be8179]",
};

export interface CertificateStatusBadgeProps {
  status: CertificateStatus;
  /** Stored error message of the check; appears as a tooltip. */
  error: string | null;
}

/** Labeled certificate status; technical errors are available as a tooltip. */
export function CertificateStatusBadge({ status, error }: CertificateStatusBadgeProps) {
  const t = useTranslation();
  return (
    <span
      // The app's own check errors are stored in English and translated here.
      title={error ? translateStoredText(error, t) : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1.25 text-[9px]",
        badgeColors[status],
      )}
    >
      <StatusDot className="size-1.25 bg-current" />
      {t(STATUS_LABEL_KEYS[status])}
    </span>
  );
}
