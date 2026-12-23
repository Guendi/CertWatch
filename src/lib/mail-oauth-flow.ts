import { timingSafeEqual } from "node:crypto";
import type { MessageKey } from "./i18n/messages/en";
import type { Translator } from "./i18n/translate";
import type { ConsentProvider } from "./mail-providers";
import { decryptSecret, encryptSecret } from "./secret-crypto";

/** Short-lived cookie between the start of the sign-in and the redirect back. */
export const OAUTH_COOKIE = "certwatch_mail_oauth";
export const OAUTH_COOKIE_PATH = "/api/mail-oauth";
export const OAUTH_COOKIE_MAX_AGE = 600;
/** Separates the cookie from other ciphertexts that use the same key. */
const COOKIE_SECRET_CONTEXT = "mail-oauth-flow";

/** Content of the encrypted cookie between start and redirect. */
interface FlowState {
  provider: ConsentProvider;
  state: string;
  verifier: string;
  /** Creation time in milliseconds; older cookies are rejected. */
  createdAt: number;
}

/** Encrypts state and PKCE verifier so that the cookie can be neither read nor changed. */
export function sealFlowState(flow: Omit<FlowState, "createdAt">) {
  return encryptSecret(JSON.stringify({ ...flow, createdAt: Date.now() }), COOKIE_SECRET_CONTEXT);
}

/** Returns the verifier only if state and provider match and the cookie has not expired. */
export function openFlowState(cookie: string | undefined, state: string | null) {
  if (!cookie || !state) return null;
  try {
    const flow = JSON.parse(decryptSecret(cookie, COOKIE_SECRET_CONTEXT)) as FlowState;
    const expected = Buffer.from(flow.state);
    const received = Buffer.from(state);
    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received) ||
      Date.now() - flow.createdAt > OAUTH_COOKIE_MAX_AGE * 1000
    )
      return null;
    return flow;
  } catch {
    return null;
  }
}

/** Feedback on the mail page; the status is in the URL, details are in the log. */
export const OAUTH_STATUS_KEYS = {
  connected: "oauth.status.connected",
  denied: "oauth.status.denied",
  expired: "oauth.status.expired",
  "not-configured": "oauth.status.notConfigured",
  failed: "oauth.status.failed",
} as const satisfies Record<string, MessageKey>;

export type OAuthStatus = keyof typeof OAUTH_STATUS_KEYS;

/** Notice about the last sign-in on the mail page. */
export interface OAuthNotice {
  message: string;
  failed: boolean;
}

/**
 * Reads the status from the URL parameter `?oauth=`. Only our own status values produce a notice:
 * arbitrary URL text never appears on the page, and inherited object keys such as "toString" are
 * not mistaken for a status.
 */
export function oauthNotice(value: unknown, t: Translator): OAuthNotice | null {
  if (typeof value !== "string" || !Object.hasOwn(OAUTH_STATUS_KEYS, value)) return null;
  const status = value as OAuthStatus;
  return { message: t(OAUTH_STATUS_KEYS[status]), failed: status !== "connected" };
}
