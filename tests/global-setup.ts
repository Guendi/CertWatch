import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ADMIN_STORAGE_STATE, E2E_ADMIN } from "./support/e2e-accounts";
import { runSeed } from "./support/run-seed";

/**
 * Creates a test administrator with a valid session so that the browser tests start signed in,
 * and removes it together with the created log entries after the run. This leaves the
 * development database unchanged. The password is random for every run.
 */
export default function globalSetup() {
  const startedAt = Date.now();
  process.env.E2E_ADMIN_PASSWORD = randomUUID();
  const { token } = JSON.parse(runSeed("seed").trim().split("\n").pop() ?? "{}");
  mkdirSync(dirname(ADMIN_STORAGE_STATE), { recursive: true });
  writeFileSync(
    ADMIN_STORAGE_STATE,
    JSON.stringify({
      cookies: [
        {
          name: "certwatch_session",
          value: token,
          domain: E2E_ADMIN.host,
          path: "/",
          expires: -1,
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    }),
  );
  return () => {
    runSeed("cleanup", String(startedAt));
  };
}
