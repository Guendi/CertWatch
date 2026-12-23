import type { ReactNode } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { PAGE_PATHS, PAGE_TITLE_KEYS, type WorkspacePage } from "@/lib/workspace-pages";
import { Footer } from "./footer";
import { PageTransition } from "./page-transition";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export interface WorkspaceShellProps {
  children: ReactNode;
  domainCount: number;
  onHelp: () => void;
  page: WorkspacePage;
}

/** Shared page layout with navigation and a scroll position that is reset on page change. */
export function WorkspaceShell({ children, domainCount, onHelp, page }: WorkspaceShellProps) {
  const t = useTranslation();
  return (
    // Modal uses the ID to make the background inert while a dialog is open.
    <div id="dashboard-shell" className="min-h-screen">
      <Sidebar domainCount={domainCount} activePage={page} onHelp={onHelp} />
      <div className="ml-61.5 laptop:ml-52.5 compact:ml-19 mobile:ml-0">
        <Topbar title={t(PAGE_TITLE_KEYS[page])} />
        <PageTransition>
          <main
            data-page-path={PAGE_PATHS[page]}
            className="mx-auto max-w-382.5 px-10.5 pt-10.75 pb-5.5 wide:pt-13.75 laptop:px-6.5 laptop:py-8 mobile:px-4 mobile:pt-6.75 mobile:pb-5"
          >
            {children}
            <Footer />
          </main>
        </PageTransition>
      </div>
    </div>
  );
}
