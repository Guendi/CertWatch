import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthUser } from "@/types/auth";
import {
  deleteExpiredSessions,
  deleteOtherSessions,
  deleteSession,
  findSessionWithUser,
  insertSession,
} from "./data/sessions";
import { AppError } from "./i18n/app-error";
import { getTranslator } from "./i18n/server";
import { hasPermission, type Permission } from "./roles";
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_COOKIE,
  sessionExpiry,
} from "./session-token";
import { DEVICE_COOKIE, DEVICE_COOKIE_SECONDS } from "./trusted-device";
import { issueDeviceToken, toAuthUser } from "./users";

/**
 * The cookie carries the Secure attribute only with HTTPS; otherwise the browser would discard it
 * when running without TLS (e.g. in an internal network) and nobody could sign in. The upstream
 * proxy reports HTTPS through `x-forwarded-proto`.
 */
async function isSecureRequest() {
  return (await headers()).get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
}

/** Starts a session for the user and sets the cookie; every sign-in gets a new token. */
export async function startSession(userId: string) {
  const token = generateSessionToken();
  const expiresAt = sessionExpiry();
  await deleteExpiredSessions();
  await insertSession(userId, hashSessionToken(token), expiresAt);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    expires: expiresAt,
  });
}

/** Device cookie of the request; the sign-in checks whether it belongs to the account. */
export async function deviceToken() {
  return (await cookies()).get(DEVICE_COOKIE)?.value;
}

/** Remembers the device after a successful sign-in; it stays trusted even after signing out. */
export async function rememberDevice(username: string) {
  const token = await issueDeviceToken(username);
  if (!token) return;
  (await cookies()).set(DEVICE_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: await isSecureRequest(),
    path: "/login",
    maxAge: DEVICE_COOKIE_SECONDS,
  });
}

/** Ends the current session in the database and in the browser. */
export async function endSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(hashSessionToken(token));
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Ends all other sessions of the user and keeps the current one. After a password change, stolen or
 * forgotten sessions thereby become invalid.
 */
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await deleteOtherSessions(userId, hashSessionToken(token));
}

/**
 * User of the current request or null. The database decides, not the cookie: an ended or expired
 * session is invalid immediately. Only one query per request.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await findSessionWithUser(hashSessionToken(token));
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  return toAuthUser(session.user);
});

/** For pages: redirects to the sign-in page without a valid session. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * For pages with restricted access: one of the permissions is enough, otherwise back to the home
 * page.
 */
export async function requirePagePermission(...permissions: Permission[]) {
  const user = await requireUser();
  if (!permissions.some((permission) => hasPermission(user, permission))) redirect("/");
  return user;
}

/**
 * For server actions: throws an application error without a valid session or without the
 * permission. If no permission is given, any signed-in session is enough.
 */
export async function requireActionPermission(permission?: Permission) {
  const user = await getCurrentUser();
  if (!user) throw new AppError("auth.sessionExpired");
  if (permission && !hasPermission(user, permission)) throw new AppError("auth.forbidden");
  return user;
}

/**
 * For route handlers: returns the user or a ready-made 401/403 response. Callers return the
 * response unchanged: `if (access instanceof Response) return access;`.
 */
export async function authorizeRequest(permission?: Permission) {
  const user = await getCurrentUser();
  if (user && (!permission || hasPermission(user, permission))) return user;
  const t = await getTranslator();
  return Response.json(
    { error: t(user ? "auth.forbidden" : "auth.sessionExpired") },
    { status: user ? 403 : 401, headers: { "Cache-Control": "no-store" } },
  );
}
