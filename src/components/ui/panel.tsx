import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type PanelProps = HTMLAttributes<HTMLElement>;

/**
 * White content card with a border, as used by the settings, group and log sections. The caller
 * deliberately sets the outer spacing because it differs from page to page.
 */
export function Panel({ className, ...props }: PanelProps) {
  return (
    <section
      className={cn("rounded-xl border border-solid border-[#dfe5e0] bg-white p-5", className)}
      {...props}
    />
  );
}
