import { createHash } from "node:crypto";
import type { Settings } from "../generated/prisma/client";
import { AppError } from "./i18n/app-error";
import { OAUTH_CALLBACK_PATH, type ConsentProvider } from "./mail-providers";
import { readMailSecret } from "./mail-secrets";

/** Sending only: gmail.send allows neither reading nor deleting messages. */
const GOOGLE_SCOPE = "openid email https://www.googleapis.com/auth/gmail.send";
const MICROSOFT_USER_SCOPE = "openid email offline_access https://graph.microsoft.com/Mail.Send";
const GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";

/** Error with a message that may safely appear in the browser and in the log. */
export class MailProviderError extends AppError {}

/** Relevant fields of the token response (RFC 6749, OpenID Connect). */
interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  id_token?: string;
}

/** Data for starting the sign-in. */
export interface AuthorizationOptions {
  redirectUri: string;
  /** Random value against CSRF; must match on the redirect back. */
  state: string;
  /** PKCE verifier; the provider only gets its SHA-256 challenge. */
  verifier: string;
}

/** Data for redeeming the authorization code. */
export interface CodeExchangeOptions {
  code: string;
  verifier: string;
  redirectUri: string;
}

/** Microsoft endpoints of the configured tenant. */
function microsoftAuthority(tenant: string) {
  return `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0`;
}

/**
 * Public base URL of the application. APP_BASE_URL takes precedence because behind a proxy the Host
 * header does not have to match the address registered with the provider.
 */
export function appOrigin(headers: Pick<Headers, "get">) {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured) return new URL(configured).origin;
  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim() || headers.get("host");
  const proto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "http";
  return new URL(`${proto}://${host ?? "localhost:3000"}`).origin;
}

/** Complete redirect URI for the app registration at Google or Microsoft. */
export function oauthRedirectUri(headers: Pick<Headers, "get">) {
  return new URL(OAUTH_CALLBACK_PATH, appOrigin(headers)).toString();
}

/** PKCE challenge (S256) for the random verifier. */
export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Checks whether client ID and secret are stored for the sign-in. */
export function consentConfigured(settings: Settings, provider: ConsentProvider) {
  return provider === "google"
    ? !!(settings.googleClientId && settings.googleClientSecret)
    : !!(
        settings.microsoftTenantId &&
        settings.microsoftClientId &&
        settings.microsoftClientSecret
      );
}

/** Sign-in URL of the provider with state (CSRF protection) and PKCE. */
export function authorizationUrl(
  settings: Settings,
  provider: ConsentProvider,
  options: AuthorizationOptions,
) {
  const google = provider === "google";
  const url = new URL(
    google ? GOOGLE_AUTHORIZE : `${microsoftAuthority(settings.microsoftTenantId)}/authorize`,
  );
  const params: Record<string, string> = {
    client_id: google ? settings.googleClientId : settings.microsoftClientId,
    redirect_uri: options.redirectUri,
    response_type: "code",
    scope: google ? GOOGLE_SCOPE : MICROSOFT_USER_SCOPE,
    state: options.state,
    code_challenge: pkceChallenge(options.verifier),
    code_challenge_method: "S256",
    // Google only reliably returns a refresh token with offline + consent.
    ...(google
      ? { access_type: "offline", prompt: "consent" }
      : { response_mode: "query", prompt: "select_account" }),
    ...(settings.mailFrom ? { login_hint: settings.mailFrom } : {}),
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

/** Exchanges the authorization code for the refresh token and the signed-in account. */
export async function exchangeAuthorizationCode(
  settings: Settings,
  provider: ConsentProvider,
  options: CodeExchangeOptions,
) {
  const tokens = await requestToken(settings, provider, {
    grant_type: "authorization_code",
    code: options.code,
    code_verifier: options.verifier,
    redirect_uri: options.redirectUri,
  });
  if (!tokens.refresh_token) throw new MailProviderError("oauthError.noRefreshToken");
  return { refreshToken: tokens.refresh_token, account: idTokenAccount(tokens.id_token) };
}

/**
 * Gets a short-lived access token. Microsoft may issue a new refresh token along with it; it is
 * returned so that the caller can store it.
 */
export async function providerAccessToken(settings: Settings) {
  const provider = settings.mailProvider === "google" ? "google" : "microsoft-user";
  const field = provider === "google" ? "googleRefreshToken" : "microsoftRefreshToken";
  if (!settings[field]) throw new MailProviderError("oauthError.notConnected");
  const tokens = await requestToken(settings, provider, {
    grant_type: "refresh_token",
    refresh_token: readMailSecret(field, settings),
  });
  return { accessToken: tokens.access_token!, refreshToken: tokens.refresh_token };
}

/** Shared token request; response texts from the provider are never passed on. */
async function requestToken(
  settings: Settings,
  provider: ConsentProvider,
  grant: Record<string, string>,
): Promise<TokenResponse> {
  const google = provider === "google";
  const endpoint = google
    ? GOOGLE_TOKEN
    : `${microsoftAuthority(settings.microsoftTenantId)}/token`;
  const body = new URLSearchParams({
    client_id: google ? settings.googleClientId : settings.microsoftClientId,
    client_secret: readMailSecret(
      google ? "googleClientSecret" : "microsoftClientSecret",
      settings,
    ),
    ...(google ? {} : { scope: MICROSOFT_USER_SCOPE }),
    ...grant,
  });
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new MailProviderError("oauthError.serverUnreachable", {
      vendor: google ? "Google" : "Microsoft",
    });
  }
  const json = (await response.json().catch(() => ({}))) as TokenResponse & { error?: string };
  if (!response.ok || !json.access_token)
    throw tokenError(json.error, google ? "Google" : "Microsoft");
  return json;
}

/** Translates OAuth error codes (RFC 6749) into instructions for the user. */
export function tokenError(code: unknown, vendor: string) {
  const safe = typeof code === "string" && /^[a-z_]{1,40}$/.test(code) ? code : "";
  if (safe === "invalid_grant") return new MailProviderError("oauthError.invalidGrant", { vendor });
  if (safe === "invalid_client" || safe === "unauthorized_client")
    return new MailProviderError("oauthError.invalidClient", { vendor });
  if (safe === "invalid_scope") return new MailProviderError("oauthError.invalidScope", { vendor });
  if (safe === "invalid_request")
    return new MailProviderError("oauthError.invalidRequest", { vendor });
  return new MailProviderError("oauthError.failed", { vendor, detail: safe ? ` (${safe})` : "" });
}

/**
 * Reads the email address from the ID token. The token comes directly from the token endpoint over
 * TLS (OIDC Core 3.1.3.7) and is used only for display, not for authorization.
 */
function idTokenAccount(idToken?: string) {
  try {
    const payload = JSON.parse(Buffer.from(idToken!.split(".")[1], "base64url").toString("utf8"));
    const account = payload.email ?? payload.preferred_username ?? "";
    return typeof account === "string" ? account.slice(0, 320) : "";
  } catch {
    return "";
  }
}
