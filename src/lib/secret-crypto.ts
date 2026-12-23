import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { AppError } from "./i18n/app-error";

const ALGORITHM = "aes-256-gcm";
const TAG_LENGTH = 16;
/** Current format: the purpose is bound through the additional authenticated data of GCM. */
const PREFIX = "enc:v2";
/** Earlier format without binding; only readable for values that are already stored. */
const LEGACY_PREFIX = "enc:v1";

/** Reads the key of exactly 32 bytes from hex or Base64 notation. */
function encryptionKey() {
  const value = process.env.SETTINGS_ENCRYPTION_KEY?.trim();
  if (!value) throw new AppError("crypto.keyMissing");
  const key = /^[0-9a-f]{64}$/i.test(value)
    ? Buffer.from(value, "hex")
    : Buffer.from(value, "base64");
  if (key.length !== 32) throw new AppError("crypto.keyLength");
  return key;
}

/**
 * Encrypts a secret with AES-256-GCM. `context` names the purpose and must match when decrypting: a
 * ciphertext therefore cannot be copied into another field. Inputs that look like a ciphertext are
 * also encrypted as ordinary text.
 */
export function encryptSecret(value: string, context: string) {
  if (!value) return value;
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv, { authTagLength: TAG_LENGTH });
  cipher.setAAD(Buffer.from(context, "utf8"));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [
    PREFIX,
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

/** Decrypts only the current format with a matching purpose. */
export function decryptSecret(value: string, context: string) {
  if (!value) return value;
  if (!value.startsWith(`${PREFIX}:`)) throw new AppError("crypto.invalidFormat");
  return decrypt(value, context);
}

/**
 * Decrypts values from our own database and also accepts the earlier format and old plain text
 * there. Never use it for values from outside (cookie, backup): these formats lack the binding to
 * the purpose.
 */
export function decryptStoredSecret(value: string, context: string) {
  if (value.startsWith(`${LEGACY_PREFIX}:`)) return decrypt(value);
  return isEncryptedSecret(value) ? decryptSecret(value, context) : value;
}

/** Recognizes both encrypted formats without decrypting the secret. */
export function isEncryptedSecret(value: string) {
  return !value || [PREFIX, LEGACY_PREFIX].some((prefix) => value.startsWith(`${prefix}:`));
}

/** Shared decryption; without `context` the earlier format without additional data applies. */
function decrypt(value: string, context?: string) {
  const [, , iv, tag, encrypted] = value.split(":");
  if (!iv || !tag || !encrypted) throw new AppError("crypto.invalidFormat");
  try {
    const decipher = createDecipheriv(ALGORITHM, encryptionKey(), Buffer.from(iv, "base64url"), {
      // Without a fixed length Node also accepts shortened tags, which are easier to guess.
      authTagLength: TAG_LENGTH,
    });
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    if (context !== undefined) decipher.setAAD(Buffer.from(context, "utf8"));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new AppError("crypto.decryptFailed");
  }
}
