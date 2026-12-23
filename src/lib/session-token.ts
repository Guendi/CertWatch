import { createHash, randomBytes } from "node:crypto";

/** Name of the session cookie; the proxy only checks that it exists, not that it is valid. */
export const SESSION_COOKIE = "certwatch_session";

/** Absolute lifetime of a session; after that a new sign-in is necessary. */
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/** Random, unguessable token for the cookie (256 bits). */
export function generateSessionToken() {
  return randomBytes(32).toString("base64url");
}

/**
 * The database only knows the hash: a database dump or backup therefore contains no valid cookies.
 * The token is random and long enough for a fast hash to be sufficient.
 */
export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Expiry time of a session started now. */
export function sessionExpiry(now = Date.now()) {
  return new Date(now + SESSION_LIFETIME_MS);
}
