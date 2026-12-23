import { CalendarPlus } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { SECRET_REMINDER_DAYS } from "@/lib/mail-providers";
import { describeSecretExpiry } from "@/lib/secret-expiry-display";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";

export interface SecretExpiryNoticeProps {
  /** Stored expiry date (YYYY-MM-DD); without a date nothing is shown. */
  expiresAt: string | null;
  /** Unsaved changes: the calendar entry would use the old date. */
  dirty: boolean;
}

/** Remaining lifetime of the client secret and download of the calendar reminder (.ics). */
export function SecretExpiryNotice({ expiresAt, dirty }: SecretExpiryNoticeProps) {
  const t = useTranslation();
  if (!expiresAt) return null;
  const { message, urgent } = describeSecretExpiry(expiresAt, t);

  return (
    <div
      className={cn(
        "col-span-full flex flex-col gap-2 rounded-lg p-3 text-sm",
        urgent ? "bg-amber-50 text-amber-900" : "border border-solid border-[#dfe5e0]",
      )}
    >
      <span>{message}</span>
      <div>
        <a
          href="/api/calendar/microsoft-secret"
          download
          aria-disabled={dirty}
          onClick={(event) => dirty && event.preventDefault()}
          className={buttonStyles("secondary", cn(dirty && "pointer-events-none opacity-50"))}
        >
          <CalendarPlus size={16} /> {t("secretExpiry.download")}
        </a>
      </div>
      <span className="text-[#69756c]">
        {dirty
          ? t("secretExpiry.saveFirst")
          : t("secretExpiry.info", { days: SECRET_REMINDER_DAYS })}
      </span>
    </div>
  );
}
