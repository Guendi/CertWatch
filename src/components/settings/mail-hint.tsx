import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * info: unobtrusive explanation; warn: notice with a yellow background; success: green
 * confirmation.
 */
export type MailHintTone = "info" | "warn" | "success";

const toneStyles: Record<MailHintTone, string> = {
  info: "text-[#69756c]",
  warn: "rounded-lg bg-amber-50 p-3 text-amber-900",
  success: "rounded-lg bg-[#edf3ed] p-3 text-[#355d46]",
};

export interface MailHintProps {
  tone?: MailHintTone;
  /** "status" or "alert" for live messages (e.g. the OAuth result). */
  role?: "status" | "alert";
  children: ReactNode;
}

/** Hint text spanning the full width of the two-column mail form. */
export function MailHint({ tone = "info", role, children }: MailHintProps) {
  return (
    <p role={role} className={cn("col-span-full m-0 text-sm", toneStyles[tone])}>
      {children}
    </p>
  );
}
