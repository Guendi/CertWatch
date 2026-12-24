import { defineConfig } from "@playwright/test";
import { ADMIN_STORAGE_STATE } from "./tests/support/e2e-accounts";

/** Browser tests use Edge locally on Windows and Playwright Chromium otherwise. */
export default defineConfig({
  testDir: "./tests",
  // Unit tests (node:test) run via `npm test`, not in the browser.
  testIgnore: "unit/**",
  fullyParallel: false,
  // The tests share one SQLite database and also perform write actions.
  workers: 1,
  // Domain checks wait for DNS, which can take more than the default of 5 seconds in CI.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  // Creates a test account; the tests start signed in (see tests/global-setup.ts).
  globalSetup: "./tests/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3002",
    storageState: ADMIN_STORAGE_STATE,
    channel:
      process.env.PLAYWRIGHT_CHANNEL ?? (process.platform === "win32" ? "msedge" : undefined),
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  webServer: {
    // CI tests a finished build without ongoing recompilation/HMR.
    // Tests start only the web server so that no real warning emails are sent.
    command: process.env.CI ? "npm run start:web" : "npm run dev:web",
    // Without APP_BASE_URL, resetting by email is off, so tests never send an email.
    env: { PORT: "3002", APP_BASE_URL: "" },
    url: "http://127.0.0.1:3002",
    reuseExistingServer: !process.env.CI,
  },
});
