/** Where the sign-in used by the browser tests is stored; created anew for every run. */
export const ADMIN_STORAGE_STATE = "tests/.auth/admin.json";

/** Test administrator; `global-setup` sets a random password for every run. */
export const E2E_ADMIN = {
  username: "e2e-admin",
  host: "127.0.0.1",
  password: () => process.env.E2E_ADMIN_PASSWORD ?? "",
};

/** Accounts and groups created by the tests start with this prefix and are removed after the run. */
export const E2E_USER_PREFIX = "e2e-";

/** Permission groups that `global-setup` creates for the tests, with their permissions. */
export const E2E_GROUPS = {
  readOnly: { name: `${E2E_USER_PREFIX}read-only`, permissions: [] },
  logReader: { name: `${E2E_USER_PREFIX}read-logs`, permissions: ["logs.read"] },
  mailer: { name: `${E2E_USER_PREFIX}mail`, permissions: ["mail.configure"] },
  checker: { name: `${E2E_USER_PREFIX}checker`, permissions: ["domains.check"] },
} as const;
