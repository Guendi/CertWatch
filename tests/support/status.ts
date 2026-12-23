import type { Locator, Page } from "@playwright/test";

/**
 * The status message of the application (toast or result text).
 *
 * The dev server occasionally shows its own hints such as "Rendering…" with `role="status"`; they
 * would make the check for the application message ambiguous.
 */
export function statusMessage(page: Page): Locator {
  return page.locator('[role="status"]:not([data-indicator-status])');
}
