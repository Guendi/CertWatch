"use client";

import { LogOut } from "lucide-react";
import { logout } from "@/app/auth-actions";
import { IconButton } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";

export interface LogoutButtonProps {
  /** Spacing and visibility for each place of use. */
  className?: string;
}

/** Icon button for signing out; a form, so that it also works without JavaScript. */
export function LogoutButton({ className }: LogoutButtonProps) {
  const t = useTranslation();
  return (
    <form action={logout} className={className}>
      <IconButton type="submit" label={t("auth.logout")}>
        <LogOut size={16} />
      </IconButton>
    </form>
  );
}
