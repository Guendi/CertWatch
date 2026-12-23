import { ChevronRight } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { StatusDot } from "@/components/ui/status-dot";
import { LanguageSelect } from "./language-select";

export interface TopbarProps {
  /** Title of the current page in the breadcrumb. */
  title: string;
}

/**
 * Shows the current workspace path above the dashboard. On narrow screens the sidebar and its
 * language selection are hidden; the selection then appears here.
 */
export function Topbar({ title }: TopbarProps) {
  const t = useTranslation();
  const user = useCurrentUser();
  return (
    <header className="flex h-19.75 items-center justify-between border-0 border-b border-solid border-line bg-[#ffffff9c] px-10.5 text-[11px] text-[#98a09b] laptop:px-6.5 mobile:h-13.75 mobile:px-5">
      <div className="flex items-center gap-3.5">
        Workspace <ChevronRight size={14} />
        <span className="text-[#58635c]">{title}</span>
      </div>
      <span className="flex items-center gap-2 text-[10px] compact:hidden">
        <StatusDot /> {t("layout.monitor")}
      </span>
      <div className="hidden items-center gap-3 compact:flex">
        <LanguageSelect hideLabel />
        {user && <LogoutButton />}
      </div>
    </header>
  );
}
