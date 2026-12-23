import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const columnClasses = { 3: "grid-cols-3", 4: "grid-cols-4" };

export interface StatGridProps {
  /** Accessible name of the card section. */
  label: string;
  /** Number of columns on wide screens. */
  columns?: keyof typeof columnClasses;
  children: ReactNode;
}

/** Named card section; always two columns on narrow screens. */
export function StatGrid({ label, columns = 4, children }: StatGridProps) {
  return (
    <section
      aria-label={label}
      className={cn(
        "mb-7.5 grid gap-4.25 wide:mb-8.75 compact:grid-cols-2 compact:gap-2.5 mobile:mb-5",
        columnClasses[columns],
      )}
    >
      {children}
    </section>
  );
}
