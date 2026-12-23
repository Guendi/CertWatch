"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { nextTabIndex } from "@/lib/tab-keyboard";
import { cn } from "@/lib/utils";

export const settingsTabs = [
  { id: "backup", labelKey: "settingsTabs.backup" },
  { id: "groups", labelKey: "groups.title" },
  { id: "internal", labelKey: "allowlist.title" },
] as const;

export type SettingsTab = (typeof settingsTabs)[number]["id"];

/** Linkable address of a tab; the first tab needs no parameter. */
export function settingsTabHref(tab: SettingsTab) {
  return tab === "backup" ? "/settings" : `/settings?tab=${tab}`;
}

export interface SettingsTabsProps {
  initial: SettingsTab;
  /** Content per tab; all panels are rendered in advance. */
  panels: Record<SettingsTab, ReactNode>;
}

/**
 * Tabs of the settings page. All panels are delivered by the server; switching works without a
 * server round trip, and the URL is merely updated and stays linkable.
 */
export function SettingsTabs({ initial, panels }: SettingsTabsProps) {
  const [active, setActive] = useState<SettingsTab>(initial);
  const tabRefs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({});
  const t = useTranslation();

  /** Activates a tab and replaces the URL without adding a history entry. */
  function select(tab: SettingsTab) {
    setActive(tab);
    window.history.replaceState(null, "", settingsTabHref(tab));
  }

  /** Arrow keys, Home and End switch tabs according to the ARIA tabs pattern. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = settingsTabs.findIndex((tab) => tab.id === active);
    const next = nextTabIndex(event.key, current, settingsTabs.length);
    if (next === null) return;
    event.preventDefault();
    const tab = settingsTabs[next].id;
    select(tab);
    tabRefs.current[tab]?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={t("page.settings")}
        onKeyDown={handleKeyDown}
        className="mt-6 flex gap-1 border-0 border-b border-solid border-line"
      >
        {settingsTabs.map((tab) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[tab.id] = element;
              }}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              // Only the active tab is part of the tab order (roving tabindex).
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              className={cn(
                "-mb-px cursor-pointer border-0 border-b-2 border-solid bg-transparent px-3.5 py-2.5 text-sm transition-colors",
                selected
                  ? "border-brand font-semibold text-brand"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>
      {settingsTabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`settings-panel-${tab.id}`}
          aria-labelledby={`settings-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="settings-panel"
        >
          {panels[tab.id]}
        </div>
      ))}
    </>
  );
}
