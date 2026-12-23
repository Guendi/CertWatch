import "server-only";
import { headers } from "next/headers";
import { isIP } from "node:net";
import type { AuditContext } from "./audit";
import { getCurrentUser } from "./auth";

/**
 * Origin of the request for the log: client IP and signed-in user. Behind a proxy, the proxy itself
 * must overwrite the configured header.
 */
export async function requestContext(): Promise<AuditContext> {
  const header = process.env.CLIENT_IP_HEADER ?? "x-forwarded-for";
  const [requestHeaders, user] = await Promise.all([headers(), getCurrentUser()]);
  const value = requestHeaders.get(header)?.split(",")[0]?.trim();
  return {
    source: "manual",
    ipAddress: value && isIP(value) ? value : null,
    username: user?.username ?? null,
  };
}
