"use client";

import Link, { useLinkStatus } from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

export interface NavigationLinkProps extends ComponentProps<typeof Link> {
  /** Text of the loading indicator; for screen readers only on narrow screens. */
  loadingLabel?: string;
}

/** The link status stays visible until the navigation has finished. */
export function NavigationLink({
  children,
  className,
  loadingLabel,
  ...props
}: NavigationLinkProps) {
  const t = useTranslation();
  return (
    <Link {...props} className={cn("relative", className)}>
      {children}
      <NavigationFeedback label={loadingLabel ?? t("layout.pageLoading")} />
    </Link>
  );
}

interface NavigationFeedbackProps {
  label: string;
}

/** Shows the loading indicator only for the link that was just clicked and has not loaded yet. */
function NavigationFeedback({ label }: NavigationFeedbackProps) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span
      role="status"
      className="absolute inset-0 z-10 flex items-center justify-start gap-[inherit] rounded-[inherit] bg-white p-[inherit] text-xs font-semibold text-brand compact:justify-center"
      // A second click while loading must not trigger another navigation.
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <LoaderCircle size={18} className="shrink-0 animate-spin" aria-hidden="true" />
      <span className="compact:sr-only">{label}</span>
    </span>
  );
}
