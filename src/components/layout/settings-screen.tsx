"use client";

import { useState, type ReactNode } from "react";
import { HelpDialog } from "@/components/dashboard/help-dialog";
import { Presence } from "@/components/ui/presence";
import { useTranslation } from "@/hooks/use-translation";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { PAGE_TITLE_KEYS, type WorkspacePage } from "@/lib/workspace-pages";
import { WorkspaceShell } from "./workspace-shell";

/** Pages with a simple header of title and description; the domain list has its own header. */
type ScreenPage = Exclude<WorkspacePage, "domains">;

const DESCRIPTION_KEYS: Record<ScreenPage, MessageKey> = {
  overview: "page.overview.description",
  mail: "page.mail.description",
  logs: "page.logs.description",
  settings: "page.settings.description",
  scheduler: "page.scheduler.description",
  users: "page.users.description",
  permissionGroups: "page.permissionGroups.description",
  account: "page.account.description",
};

export interface SettingsScreenProps {
  page: ScreenPage;
  /** Number of domains for the counter in the navigation. */
  domainCount: number;
  children: ReactNode;
}

/** Adds title, description and help dialog to the shared page layout. */
export function SettingsScreen({ page, domainCount, children }: SettingsScreenProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const t = useTranslation();
  return (
    <>
      <WorkspaceShell page={page} domainCount={domainCount} onHelp={() => setHelpOpen(true)}>
        <h1>{t(PAGE_TITLE_KEYS[page])}</h1>
        <p className="text-sm text-muted">{t(DESCRIPTION_KEYS[page])}</p>
        {children}
      </WorkspaceShell>
      <Presence>{helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}</Presence>
    </>
  );
}
