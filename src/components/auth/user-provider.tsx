"use client";

import { createContext, type ReactNode } from "react";
import type { AuthUser } from "@/types/auth";

/** Signed-in user of the request; null on pages without sign-in (sign-in, initial setup). */
export const UserContext = createContext<AuthUser | null>(null);

export interface UserProviderProps {
  user: AuthUser | null;
  children: ReactNode;
}

/**
 * Provides client components with the signed-in user, e.g. to hide menu items and buttons. This is
 * for convenience only: permissions are always enforced on the server.
 */
export function UserProvider({ user, children }: UserProviderProps) {
  return <UserContext value={user}>{children}</UserContext>;
}
