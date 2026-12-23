import type { Settings } from "../generated/prisma/client";
import { SECRET_FIELDS, type SecretField } from "./mail-providers";
import {
  decryptSecret,
  decryptStoredSecret,
  encryptSecret,
  isEncryptedSecret,
} from "./secret-crypto";

/** SMTP server and user for which a password was entered. */
export type SmtpLogin = Pick<Settings, "smtpHost" | "smtpUser">;

/** Credentials together with the values they are bound to. */
export type MailSecrets = SmtpLogin & Pick<Settings, SecretField>;

/**
 * Purpose of a secret. The SMTP password is valid only for exactly the server and user it was
 * entered for: otherwise changing the server would be enough to redirect the password there.
 */
function secretContext(field: SecretField, { smtpHost, smtpUser }: SmtpLogin) {
  return JSON.stringify(field === "smtpPassword" ? [field, smtpHost, smtpUser] : [field]);
}

/** Checks whether a stored SMTP password is still valid for the new values. */
export function isSameSmtpLogin(first: SmtpLogin, second: SmtpLogin) {
  return first.smtpHost === second.smtpHost && first.smtpUser === second.smtpUser;
}

/** Encrypts a single secret for its field. */
export function encryptMailSecret(field: SecretField, value: string, login: SmtpLogin) {
  return encryptSecret(value, secretContext(field, login));
}

/** Encrypts all secrets that a checked mail form contains for saving. */
export function encryptMailSecrets<T extends Partial<MailSecrets>>(update: T): T {
  const login = { smtpHost: update.smtpHost ?? "", smtpUser: update.smtpUser ?? "" };
  const encrypted = SECRET_FIELDS.flatMap((field) => {
    const value = update[field];
    return value === undefined ? [] : [[field, encryptMailSecret(field, value, login)]];
  });
  return { ...update, ...Object.fromEntries(encrypted) };
}

/** Reads a secret from the stored settings. */
export function readMailSecret(field: SecretField, settings: MailSecrets) {
  return decryptStoredSecret(settings[field], secretContext(field, settings));
}

/** Reads a secret from a backup; values that are not bound to their field are rejected. */
export function readBackupSecret(field: SecretField, settings: MailSecrets) {
  return decryptSecret(settings[field], secretContext(field, settings));
}

/**
 * Secret for the export in the current format. Ciphertexts that the current key cannot read stay
 * unchanged so that the other data can still be exported.
 */
export function exportMailSecret(field: SecretField, settings: MailSecrets) {
  try {
    return encryptMailSecret(field, readMailSecret(field, settings), settings);
  } catch (error) {
    if (isEncryptedSecret(settings[field])) return settings[field];
    throw error;
  }
}
