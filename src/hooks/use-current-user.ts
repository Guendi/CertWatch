"use client";

import { useContext } from "react";
import { UserContext } from "@/components/auth/user-provider";
import { hasPermission, type Permission } from "@/lib/roles";

/** Signed-in user; null if the page is shown without sign-in. */
export function useCurrentUser() {
  return useContext(UserContext);
}

/** Checks a permission of the signed-in user, e.g. to hide a button. */
export function useCan() {
  const user = useCurrentUser();
  return (permission: Permission) => user !== null && hasPermission(user, permission);
}
