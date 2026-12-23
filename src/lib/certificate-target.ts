import { domainToASCII } from "node:url";
import ipaddr from "ipaddr.js";
import { AppError } from "./i18n/app-error";

/** DNS/SNI hostname and TLS port of a normalized check target. */
export interface CertificateTarget {
  hostname: string;
  port: number;
}

/** Normalizes domains/URLs; an explicitly given port is kept even for HTTP URLs. */
export function normalizeDomain(input: string) {
  const raw = input.trim().toLowerCase();
  if (!raw || raw.length > 2048 || /[\u0000-\u0020\u007f\\]/.test(raw)) {
    throw new AppError("domain.invalid");
  }

  let url: URL;
  try {
    // TLS is checked regardless of the pasted URL scheme. Unify to HTTPS before parsing so
    // that URL does not remove an explicit HTTP port 80.
    const source = raw.includes("://") ? raw : `https://${raw}`;
    url = new URL(source.replace(/^http:\/\//, "https://"));
  } catch {
    throw new AppError("domain.invalid");
  }

  const hostname = domainToASCII(url.hostname).replace(/\.$/, "");
  const port = url.port ? Number(url.port) : 443;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    hostname.length > 253 ||
    !hostname.includes(".") ||
    !hostname.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
    ipaddr.isValid(hostname)
  ) {
    throw new AppError("domain.notPublic");
  }

  // An explicit default port 443 corresponds to the same database key as no port.
  return url.port ? `${hostname}:${url.port}` : hostname;
}

/** Validates stored/imported targets again before DNS or TLS are called. */
export function parseCertificateTarget(input: string): CertificateTarget {
  const url = new URL(`https://${normalizeDomain(input)}`);
  return { hostname: url.hostname, port: url.port ? Number(url.port) : 443 };
}
