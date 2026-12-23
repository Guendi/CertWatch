import type { CertificateStatus } from "@/types/domain";
import { useTranslation } from "@/hooks/use-translation";
import type { Translator } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";

/** Remaining days that correspond to the full bar; longer lifetimes stay at 100%. */
const FULL_BAR_DAYS = 90;
/** Minimum width in percent so that even very short remaining lifetimes stay visible. */
const MIN_BAR_PERCENT = 3;

const colors: Record<CertificateStatus, string> = {
  valid: "text-[#719b7a]",
  soon: "text-[#c29c55]",
  expired: "text-[#c48478]",
  error: "text-[#c48478]",
};

export interface RemainingLifetimeProps {
  /** Remaining days, rounded up; null without a known expiry date. */
  days: number | null;
  status: CertificateStatus;
}

/** Remaining lifetime with a decorative bar; 90 days correspond to the full width. */
export function RemainingLifetime({ days, status }: RemainingLifetimeProps) {
  const t = useTranslation();
  const width =
    days === null ? 0 : Math.max(MIN_BAR_PERCENT, Math.min(100, (days / FULL_BAR_DAYS) * 100));

  return (
    <div className={cn("w-25", colors[status])}>
      <strong className="text-[10px] font-medium">{lifetimeLabel(days, status, t)}</strong>
      <div aria-hidden="true" className="mt-1.75 h-0.75 w-21.25 rounded-[5px] bg-[#eef2ed]">
        {/* The percentage comes from runtime data, so it cannot be a static utility class. */}
        <span className="block h-0.75 rounded-[5px] bg-current" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

/** Text for the remaining lifetime: placeholder, "Today", "Expired" or number of days. */
function lifetimeLabel(days: number | null, status: CertificateStatus, t: Translator) {
  if (days === null) return "—";
  if (days > 0) return t("domains.remainingDays", { count: days });
  return t(status === "expired" ? "status.expired" : "domains.expiresToday");
}
