import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Color of the dialog icon: neutral (brand color) or a warning before final actions. */
export type DialogTone = "brand" | "danger";

const iconColors: Record<DialogTone, string> = {
  brand: "text-brand",
  danger: "text-[#b75449]",
};

export interface DialogHeaderProps {
  /** Must match the `titleId` of the surrounding Modal so that the dialog has a name. */
  titleId: string;
  title: ReactNode;
  icon: LucideIcon;
  tone?: DialogTone;
  /** Explanatory text below the title. */
  children?: ReactNode;
}

/** Consistent dialog header with icon, heading and short description. */
export function DialogHeader({
  titleId,
  title,
  icon: Icon,
  tone = "brand",
  children,
}: DialogHeaderProps) {
  return (
    <>
      <Icon size={28} className={iconColors[tone]} />
      <h2 id={titleId} className="mt-5 text-[22px]">
        {title}
      </h2>
      {children && <p className="text-[12px] leading-[1.8] text-[#849087]">{children}</p>}
    </>
  );
}

export interface DialogActionsProps {
  children: ReactNode;
  className?: string;
}

/** Right-aligned button row at the end of the dialog (cancel left, primary action right). */
export function DialogActions({ children, className }: DialogActionsProps) {
  return <div className={cn("mt-6 flex justify-end gap-3", className)}>{children}</div>;
}
