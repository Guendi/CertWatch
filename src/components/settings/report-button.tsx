import { Send } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";
import { PendingIcon } from "@/components/ui/pending-icon";

export interface ReportButtonProps {
  sending: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** Prominent send button with a pending state and protection against double submission. */
export function ReportButton({ sending, disabled, onClick }: ReportButtonProps) {
  const t = useTranslation();
  return (
    <Button
      variant="primary"
      className="px-5 py-3 text-sm shadow-md"
      disabled={disabled}
      aria-busy={sending}
      onClick={onClick}
    >
      <PendingIcon pending={sending} icon={Send} size={17} />
      {t(sending ? "report.sending" : "report.send")}
    </Button>
  );
}
