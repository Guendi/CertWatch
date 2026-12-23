import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-token";

/**
 * Only a preliminary check: without a session cookie, the request goes straight to the sign-in
 * page. Whether the session is valid is decided by the database in `requireUser`; every page,
 * server action and route handler checks for itself. Server actions are left out so that they can
 * report their own error instead of receiving a sign-in page as the response.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE) || request.headers.has("next-action"))
    return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // API routes respond with 401 instead of a redirect; sign-in, password reset
  // and assets stay open.
  matcher: [
    "/((?!api|login|setup|forgot-password|reset-password|_next/static|_next/image|icon\\.svg).*)",
  ],
};
