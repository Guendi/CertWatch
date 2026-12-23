import { cn } from "@/lib/utils";

export interface StatusDotProps {
  className?: string;
}

/** Decorative status dot; the adjacent text always conveys the meaning. */
export function StatusDot({ className }: StatusDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-1.5 shrink-0 rounded-full bg-[#729c7f]", className)}
    />
  );
}
