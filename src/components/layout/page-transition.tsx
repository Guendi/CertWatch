"use client";

import { useLayoutEffect, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export interface PageTransitionProps {
  children: ReactNode;
}

/** React starts the page transition only once the new content is ready. */
export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();

  // New pages start at the top; links with an anchor (#…) keep their target.
  useLayoutEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <ViewTransition
      key={pathname}
      name="page-content"
      default="none"
      share="page-fade"
      enter="page-fade"
      exit="page-fade"
    >
      {children}
    </ViewTransition>
  );
}
