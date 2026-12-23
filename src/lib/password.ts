import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Cost of scrypt (OWASP recommendation N=2^16, r=8, p=2, about 64 MiB); stored in the hash and
 * therefore changeable.
 */
const COST = { N: 65_536, r: 8, p: 2 } as const;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const PREFIX = "scrypt:v1";
/** scrypt needs 128·N·r bytes; the Node default (32 MiB) would be too low. */
const MAX_MEMORY = 128 * 1024 * 1024;

function deriveKey(password: string, salt: Buffer, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

/** Hashes a password with a random salt; the result contains parameters, salt and key. */
export async function hashPassword(password: string) {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt, { ...COST, maxmem: MAX_MEMORY });
  return [
    PREFIX,
    COST.N,
    COST.r,
    COST.p,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join(":");
}

/** Compares in constant time; a damaged or foreign hash returns `false` instead of an error. */
export async function verifyPassword(password: string, stored: string) {
  const [scheme, version, n, r, p, salt, key] = stored.split(":");
  if (`${scheme}:${version}` !== PREFIX || !salt || !key) return false;
  const expected = Buffer.from(key, "base64url");
  const actual = await deriveKey(password, Buffer.from(salt, "base64url"), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEMORY,
  }).catch(() => null);
  return actual !== null && actual.length === expected.length && timingSafeEqual(actual, expected);
}
