import { findUserWithPasswordHash } from "./data/users";
import {
  consumeResetToken,
  isResetTokenValid,
  lastResetRequestAt,
  replaceResetToken,
} from "./data/password-reset";
import { loadStoredSettings } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { translatorFor } from "./i18n/translate";
import { isManualLock } from "./login-lock";
import { sendMail } from "./mail";
import { isMailProvider } from "./mail-providers";
import { isMailConfigured } from "./mail-readiness";
import { hashPassword } from "./password";
import { forgotPasswordSchema, resetPasswordSchema } from "./schemas/auth";
import {
  generateSessionToken as generateResetToken,
  hashSessionToken as hashResetToken,
} from "./session-token";
import { parseInput } from "./validation";

/** Lifetime of a link; short because it opens the account without a password. */
export const RESET_TOKEN_MINUTES = 60;

/** Minimum time between two emails for the same account so that nobody can flood a mailbox. */
const RESET_REQUEST_COOLDOWN_MS = 2 * 60_000;

/**
 * Public address for the link in the email. It deliberately comes only from `APP_BASE_URL` and
 * never from the Host header of the request: otherwise an attacker with a forged host could trigger
 * an email that links to their own site and capture the token ("reset poisoning").
 */
function resetBaseUrl() {
  const configured = process.env.APP_BASE_URL?.trim();
  if (!configured) return null;
  try {
    return new URL(configured);
  } catch {
    return null;
  }
}

/** Reset link with the token; `null` as long as `APP_BASE_URL` is missing or invalid. */
export function resetLink(token: string) {
  const base = resetBaseUrl();
  if (!base) return null;
  const link = new URL("/reset-password", base);
  link.searchParams.set("token", token);
  return link.toString();
}

/** Whether resetting by email is possible: sending is configured and the address is known. */
export async function isPasswordResetAvailable() {
  const stored = resetBaseUrl() ? await loadStoredSettings() : null;
  if (!stored || !isMailProvider(stored.mailProvider)) return false;
  return isMailConfigured({
    mailProvider: stored.mailProvider,
    mailTo: stored.mailTo,
    smtpHost: stored.smtpHost,
    mailFrom: stored.mailFrom,
    googleConnected: !!stored.googleRefreshToken,
    microsoftConnected: !!stored.microsoftRefreshToken,
  });
}

/** Newly created link for an account, ready to be sent. */
export interface ResetRequest {
  username: string;
  email: string;
  token: string;
}

/**
 * Creates a link for the account that the name or email address refers to. Returns `null` if there
 * is no account, the administrator has locked it or a link was sent only just now. The caller gives
 * the same answer in every case so that nobody learns which accounts exist; the email is sent only
 * after the response so that the response time does not reveal anything either.
 */
export async function createResetRequest(
  input: unknown,
  now = new Date(),
): Promise<ResetRequest | null> {
  const { identifier } = parseInput(forgotPasswordSchema, input);
  const user = await findUserWithPasswordHash(identifier);
  if (!user || isManualLock(user.lockedUntil)) return null;
  const lastRequest = await lastResetRequestAt(user.id);
  if (lastRequest && now.getTime() - lastRequest.getTime() < RESET_REQUEST_COOLDOWN_MS) return null;
  const token = generateResetToken();
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_MINUTES * 60_000);
  await replaceResetToken(user.id, hashResetToken(token), expiresAt, now);
  return { username: user.username, email: user.email, token };
}

/** Sends the link to the user's address with the delivery method from the settings. */
export async function sendResetMail({ username, email, token }: ResetRequest) {
  const settings = await loadStoredSettings();
  const link = resetLink(token);
  if (!settings || !link) throw new AppError("passwordReset.unavailable");
  const t = translatorFor(settings.mailLocale);
  const body = t("resetMail.body", { username, link, minutes: RESET_TOKEN_MINUTES });
  await sendMail(settings, t("resetMail.subject"), body, undefined, email);
}

/**
 * Whether the link from the email is still valid; if not, the page shows a notice instead of the
 * form.
 */
export function isResetLinkValid(token: string | undefined, now = new Date()) {
  return token ? isResetTokenValid(hashResetToken(token), now) : Promise.resolve(false);
}

/** Sets the new password with a valid link; the link is used up afterwards. */
export async function resetPasswordWithToken(input: unknown, now = new Date()) {
  const { token, password } = parseInput(resetPasswordSchema, input);
  const user = await consumeResetToken(hashResetToken(token), now, await hashPassword(password));
  if (!user) throw new AppError("passwordReset.invalidToken");
  return user;
}
