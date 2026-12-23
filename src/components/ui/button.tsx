import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Color variants for actions: primary, secondary and final (destructive) action. */
export type ButtonVariant = "primary" | "secondary" | "danger";

const baseStyle =
  "inline-flex items-center justify-center gap-2 rounded-[7px] border border-solid px-3.75 py-2.75 text-[11px] font-[550] whitespace-nowrap";

const variants: Record<ButtonVariant, string> = {
  primary: "border-brand bg-brand text-white shadow-[0_2px_3px_#243f2810] hover:bg-[#355d46]",
  secondary: "border-[#dfe5e0] bg-white px-3 py-2.25 text-[#69756c] hover:bg-[#f3f6f3]",
  danger:
    "border-[#b75449] bg-[#b75449] text-white shadow-[0_2px_3px_#243f2810] hover:bg-[#984339]",
};

/**
 * Classes of a button, so that links (e.g. downloads) look exactly like buttons too. Custom classes
 * are appended last and override conflicting utilities.
 */
export function buttonStyles(variant: ButtonVariant = "primary", className?: string) {
  return cn(baseStyle, variants[variant], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/** Consistent action button; native attributes and custom classes remain available. */
export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles(variant, className)} {...props} />;
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; icon buttons have no visible text. */
  label: string;
}

/**
 * Compact table button with a mandatory label. It serves as the name for screen readers and appears
 * as a tooltip on hover (`title`); a custom tooltip would be clipped in the scrolling tables.
 */
export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "rounded border-0 bg-transparent p-1.25 text-[#a4afa5] hover:bg-[#edf3ed] hover:text-[#456c51]",
        className,
      )}
      {...props}
    />
  );
}
