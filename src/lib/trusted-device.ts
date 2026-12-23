import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createAttemptLimiter } from "./attempt-limit";

/** Cookie by which a browser is recognized after a successful sign-in. */
export const DEVICE_COOKIE = "certwatch_device";
export const DEVICE_COOKIE_SECONDS = 180 * 24 * 60 * 60;

/**
 * Attempts of a trusted device per time window; after that the lock of the account applies again.
 */
const MAX_DEVICE_ATTEMPTS = 10;
const DEVICE_WINDOW_MS = 15 * 60_000;
const limiter = createAttemptLimiter(MAX_DEVICE_ATTEMPTS, DEVICE_WINDOW_MS);

interface DeviceOwner {
  id: string;
  passwordHash: string;
}

/** The password hash is the key: a new password invalidates all device cookies. */
function signature(nonce: string, { id, passwordHash }: DeviceOwner) {
  return createHmac("sha256", passwordHash)
    .update(JSON.stringify(["trusted-device", id, nonce]))
    .digest();
}

/** Creates the cookie value for a device that has just signed in successfully. */
export function createDeviceToken(owner: DeviceOwner) {
  const nonce = randomBytes(16).toString("base64url");
  return `${nonce}.${signature(nonce, owner).toString("base64url")}`;
}

/**
 * Whether the attempt comes from a trusted device of this account that still has attempts left.
 * Such attempts bypass the automatic lock: otherwise anyone who knows a username could permanently
 * lock out the owner with wrong passwords.
 */
export function reserveDeviceAttempt(
  token: string | undefined,
  owner: DeviceOwner,
  now = Date.now(),
) {
  const [nonce, given] = token?.split(".") ?? [];
  if (!nonce || !given) return false;
  const expected = signature(nonce, owner);
  const actual = Buffer.from(given, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
  return limiter.reserve(nonce, now) === "allowed";
}
