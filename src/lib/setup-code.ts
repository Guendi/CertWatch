import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Per process instead of per module because Next.js may bundle pages and server actions separately.
 */
const store = globalThis as typeof globalThis & { certwatchSetupCode?: string };

/**
 * One-time code for the initial setup. It appears only in the server log: the first administrator
 * is therefore created by whoever runs the server, not by whoever finds the page first. A restart
 * generates a new code.
 */
export function announceSetupCode() {
  if (store.certwatchSetupCode) return store.certwatchSetupCode;
  store.certwatchSetupCode = randomBytes(8).toString("hex");
  console.info(`CertWatch: initial setup code: ${store.certwatchSetupCode}`);
  return store.certwatchSetupCode;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Compares without a measurable time difference; upper and lower case do not matter. */
export function isSetupCode(input: string) {
  return timingSafeEqual(digest(input.trim().toLowerCase()), digest(announceSetupCode()));
}

/** Discards the code once the first administrator has been created. */
export function discardSetupCode() {
  delete store.certwatchSetupCode;
}
