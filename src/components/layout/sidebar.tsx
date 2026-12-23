import type { LucideIcon } from "lucide-react";
import {
  Clock3,
  Globe2,
  LayoutDashboard,
  Mail,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import {
  PAGE_PATHS,
  PAGE_PERMISSIONS,
  PAGE_TITLE_KEYS,
  type WorkspacePage,
} from "@/lib/workspace-pages";
import { NavigationItem } from "./navigation-item";
import { NavigationLink } from "./navigation-link";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarFooter } from "./sidebar-footer";

/** Order and icons of the menu items; titles and paths come from the central page list. */
const MENU: { page: WorkspacePage; icon: LucideIcon }[] = [
  { page: "overview", icon: LayoutDashboard },
  { page: "domains", icon: Globe2 },
  { page: "scheduler", icon: Clock3 },
  { page: "mail", icon: Mail },
  { page: "settings", icon: Settings },
  { page: "logs", icon: ScrollText },
  { page: "users", icon: Users },
  { page: "permissionGroups", icon: ShieldCheck },
];

/** Menu items the signed-in user may open. */
function useVisibleMenu() {
  const can = useCan();
  return MENU.filter(({ page }) => {
    const permission = PAGE_PERMISSIONS[page];
    return !permission || can(permission);
  });
}

export interface SidebarProps {
  domainCount: number;
  onHelp: () => void;
  activePage: WorkspacePage;
}

/** Workspace navigation; reduced to icons on tablets, a text bar on mobile. */
export function Sidebar({ domainCount, onHelp, activePage }: SidebarProps) {
  const t = useTranslation();
  const menu = useVisibleMenu();
  return (
    <>
      <aside className="fixed inset-y-0 left-0 flex w-61.5 flex-col border-0 border-r border-solid border-line bg-white px-5 pt-8.75 laptop:w-52.5 laptop:px-3.5 compact:w-19 compact:px-3 compact:py-6.25 mobile:hidden">
        <SidebarBrand />
        <nav className="mt-10" aria-label="Workspace">
          {menu.map(({ page, icon }) => (
            <NavigationItem
              key={page}
              icon={icon}
              label={t(PAGE_TITLE_KEYS[page])}
              href={PAGE_PATHS[page]}
              active={activePage === page}
              // Only "My domains" shows the number of monitored domains.
              count={page === "domains" ? domainCount : undefined}
            />
          ))}
        </nav>
        <SidebarFooter onHelp={onHelp} />
      </aside>
      <MobileNavigation activePage={activePage} />
    </>
  );
}

interface MobileNavigationProps {
  activePage: WorkspacePage;
}

/** Horizontally scrollable text navigation that replaces the sidebar on mobile. */
function MobileNavigation({ activePage }: MobileNavigationProps) {
  const t = useTranslation();
  const menu = useVisibleMenu();
  return (
    <nav
      aria-label={t("layout.mobileNavigation")}
      className="hidden gap-4 overflow-x-auto border-0 border-b border-solid border-line bg-white px-4 py-3 text-sm whitespace-nowrap mobile:flex"
    >
      {menu.map(({ page }) => (
        <NavigationLink
          key={page}
          href={PAGE_PATHS[page]}
          aria-current={activePage === page ? "page" : undefined}
        >
          {t(PAGE_TITLE_KEYS[page])}
        </NavigationLink>
      ))}
    </nav>
  );
}
