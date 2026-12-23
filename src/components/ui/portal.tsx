"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export interface PortalProps {
  children: ReactNode;
}

/**
 * Renders dialogs directly in `document.body` so that they are not confined to tables or tabs.
 * During server-side rendering there is no document yet.
 */
export function Portal({ children }: PortalProps) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
