import type { MessageKey } from "./i18n/messages/en";
import type { Permission } from "./roles";

/** All pages of the workspace; one central list prevents diverging titles and paths. */
export type WorkspacePage =
  | "overview"
  | "domains"
  | "scheduler"
  | "mail"
  | "logs"
  | "settings"
  | "users"
  | "permissionGroups"
  | "account";

/** Translation key of the display name of each page for the top bar and page heading. */
export const PAGE_TITLE_KEYS = {
  overview: "page.overview",
  domains: "page.domains",
  scheduler: "page.scheduler",
  mail: "page.mail",
  logs: "page.logs",
  settings: "page.settings",
  users: "page.users",
  permissionGroups: "page.permissionGroups",
  account: "page.account",
} as const satisfies Record<WorkspacePage, MessageKey>;

/** Route of each page; used for the navigation and the data-page-path attribute. */
export const PAGE_PATHS: Record<WorkspacePage, string> = {
  overview: "/",
  domains: "/domains",
  scheduler: "/scheduler",
  mail: "/mail",
  logs: "/logs",
  settings: "/settings",
  users: "/users",
  permissionGroups: "/permission-groups",
  account: "/account",
};

/** Permission required by a page; pages without an entry are visible to all signed-in users. */
export const PAGE_PERMISSIONS: Partial<Record<WorkspacePage, Permission>> = {
  mail: "mail.configure",
  logs: "logs.read",
  settings: "system.manage",
  users: "users.manage",
  permissionGroups: "users.manage",
};
