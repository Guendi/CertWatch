import { ArrowUpRight, CircleHelp, ShieldCheck } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { isRole, ROLE_LABEL_KEYS } from "@/lib/roles";
import { PAGE_PATHS } from "@/lib/workspace-pages";
import { StatusDot } from "@/components/ui/status-dot";
import { UserAvatar } from "@/components/ui/user-avatar";
import { LanguageSelect } from "./language-select";
import { NavigationLink } from "./navigation-link";

export interface SidebarFooterProps {
  onHelp: () => void;
}

/** Workspace note, help access, language selection and signed-in user. */
export function SidebarFooter({ onHelp }: SidebarFooterProps) {
  const t = useTranslation();
  return (
    <div className="mt-auto pt-20 compact:hidden">
      <CockpitTeaser />
      <button
        type="button"
        onClick={onHelp}
        className="mt-4.75 mb-2 flex w-full items-center gap-3 rounded-[7px] border-0 bg-transparent py-3.25 pr-3.5 pl-3 text-left text-[11px] font-medium text-[#7b8580] hover:bg-[#f0f4f1]"
      >
        <CircleHelp size={18} /> {t("layout.help")} <ArrowUpRight size={15} className="ml-auto" />
      </button>
      <LanguageSelect className="mb-4.75 pr-3.5 pl-3" />
      <UserBadge />
    </div>
  );
}

/** Decorative note box with a watermark icon. */
function CockpitTeaser() {
  const t = useTranslation();
  return (
    <div className="relative overflow-hidden rounded-[9px] border border-solid border-[#bdd4c3] bg-[#e0ede3] px-3.25 py-4.25 text-[10px] font-semibold text-[#355d46]">
      <StatusDot className="mr-1.5" /> {t("layout.cockpit")}
      <p className="relative z-1 mt-2.5 mb-0 text-[11px] leading-[1.8] font-normal text-[#526e5b]">
        {t("layout.cockpitLine1")}
        <br />
        {t("layout.cockpitLine2")}
      </p>
      <ShieldCheck
        size={42}
        className="absolute right-1.75 bottom-3.75 -rotate-10 text-[#bdd4c3]"
      />
    </div>
  );
}

/** Shows the signed-in user with their role, links to "My account" and offers signing out. */
function UserBadge() {
  const user = useCurrentUser();
  const t = useTranslation();
  if (!user) return null;
  return (
    <div className="flex items-center gap-2.25 border-0 border-t border-solid border-line py-5 text-[11px] font-semibold">
      <NavigationLink
        href={PAGE_PATHS.account}
        aria-label={t("page.account")}
        className="flex min-w-0 items-center gap-2.25 text-inherit no-underline"
      >
        <UserAvatar
          username={user.username}
          avatarVersion={user.avatarVersion}
          className="size-8 text-[10px]"
        />
        <div className="min-w-0">
          <span className="block truncate">{user.username}</span>
          <small className="mt-1 block text-[10px] font-normal text-muted">
            {isRole(user.role) ? t(ROLE_LABEL_KEYS[user.role]) : user.role}
          </small>
        </div>
      </NavigationLink>
      <LogoutButton className="ml-auto" />
    </div>
  );
}
