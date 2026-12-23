import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { failureReason, writeLog } from "@/lib/audit";
import { loadStoredSettings, updateSettings } from "@/lib/data/settings";
import { AppError } from "@/lib/i18n/app-error";
import { storageTranslator } from "@/lib/i18n/translate";
import { MAIL_PROVIDER_LABEL_KEYS } from "@/lib/mail-providers";
import { appOrigin, exchangeAuthorizationCode, oauthRedirectUri } from "@/lib/mail-oauth";
import {
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  openFlowState,
  type OAuthStatus,
} from "@/lib/mail-oauth-flow";
import { authorizeRequest } from "@/lib/auth";
import { encryptMailSecret } from "@/lib/mail-secrets";
import { requestContext } from "@/lib/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Provider callback: checks state, exchanges the code and saves the refresh token. */
export async function GET(request: NextRequest) {
  const access = await authorizeRequest("mail.server");
  if (access instanceof Response) return access;
  const params = request.nextUrl.searchParams;
  const context = await requestContext();
  const flow = openFlowState(request.cookies.get(OAUTH_COOKIE)?.value, params.get("state"));
  const providerError = params.get("error");
  let status: OAuthStatus = "connected";
  if (providerError) {
    status = providerError === "access_denied" ? "denied" : "failed";
    await writeLog({
      ...context,
      level: "error",
      event: "mail.oauth.failed",
      // Log only the standardized error code, never arbitrary text from the URL.
      message: `Sign-in rejected by the provider (${/^[a-z_]{1,40}$/.test(providerError) ? providerError : "unknown"}).`,
    });
  } else if (!flow || !params.get("code")) {
    status = "expired";
  } else {
    try {
      const settings = await loadStoredSettings();
      if (!settings || settings.mailProvider !== flow.provider)
        throw new AppError("oauthError.providerChanged");
      const { refreshToken, account } = await exchangeAuthorizationCode(settings, flow.provider, {
        code: params.get("code")!,
        verifier: flow.verifier,
        redirectUri: oauthRedirectUri(request.headers),
      });
      await updateSettings(
        flow.provider === "google"
          ? {
              googleRefreshToken: encryptMailSecret("googleRefreshToken", refreshToken, settings),
              googleAccount: account,
            }
          : {
              microsoftRefreshToken: encryptMailSecret(
                "microsoftRefreshToken",
                refreshToken,
                settings,
              ),
              microsoftAccount: account,
            },
      );
      await writeLog({
        ...context,
        event: "mail.oauth.connected",
        message: `${storageTranslator(MAIL_PROVIDER_LABEL_KEYS[flow.provider])}: account connected.`,
      });
      revalidatePath("/mail");
    } catch (error) {
      status = "failed";
      await writeLog({
        ...context,
        level: "error",
        event: "mail.oauth.failed",
        message: failureReason(error),
      });
    }
  }
  const response = NextResponse.redirect(
    new URL(`/mail?oauth=${status}`, appOrigin(request.headers)),
  );
  response.cookies.set(OAUTH_COOKIE, "", { path: OAUTH_COOKIE_PATH, maxAge: 0 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
