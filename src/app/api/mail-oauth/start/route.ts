import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest } from "@/lib/auth";
import { loadStoredSettings } from "@/lib/data/settings";
import { isConsentProvider } from "@/lib/mail-providers";
import { appOrigin, authorizationUrl, consentConfigured, oauthRedirectUri } from "@/lib/mail-oauth";
import {
  OAUTH_COOKIE,
  OAUTH_COOKIE_MAX_AGE,
  OAUTH_COOKIE_PATH,
  sealFlowState,
} from "@/lib/mail-oauth-flow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Redirects to the Google or Microsoft sign-in; only for the saved delivery method. */
export async function GET(request: NextRequest) {
  const access = await authorizeRequest("mail.server");
  if (access instanceof Response) return access;
  const provider = request.nextUrl.searchParams.get("provider");
  const settings = await loadStoredSettings();
  if (
    !isConsentProvider(provider) ||
    !settings ||
    settings.mailProvider !== provider ||
    !consentConfigured(settings, provider)
  )
    return NextResponse.redirect(new URL("/mail?oauth=not-configured", appOrigin(request.headers)));
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const redirectUri = oauthRedirectUri(request.headers);
  const response = NextResponse.redirect(
    authorizationUrl(settings, provider, { redirectUri, state, verifier }),
  );
  response.cookies.set(OAUTH_COOKIE, sealFlowState({ provider, state, verifier }), {
    httpOnly: true,
    // Lax: the cookie must be sent along with the provider's top-level redirect.
    sameSite: "lax",
    secure: redirectUri.startsWith("https:"),
    path: OAUTH_COOKIE_PATH,
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
