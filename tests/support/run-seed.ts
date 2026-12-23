import { execFileSync } from "node:child_process";

/** Runs the seed script with tsx so that it uses the same modules as the application. */
export function runSeed(...args: string[]) {
  return execFileSync(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "tests/support/e2e-seed.ts", ...args],
    { encoding: "utf8", env: process.env },
  );
}

/** Creates a reset link for a test account and returns its token; no mail is sent. */
export function issueResetToken(username: string) {
  const { token } = JSON.parse(runSeed("reset-token", username).trim().split("\n").pop() ?? "{}");
  return token as string;
}
