import { normalizeDomain, type CertificateTarget } from "./certificate-target";
import { parseCertificateAddress, isPrivateCertificateAddress } from "./certificate-address";
import { AppError } from "./i18n/app-error";
import type { InternalCertificateTarget } from "../types/certificate-target";

/** Checks stored internal targets again; damaged records do not open a connection. */
export function validateInternalTargets(entries: unknown): InternalCertificateTarget[] {
  try {
    if (!Array.isArray(entries)) throw new Error("Expected array");
    const targets = new Set<string>();
    return entries.map((entry: unknown) => {
      if (!entry || typeof entry !== "object") throw new Error("Expected target object");
      const { hostname, port, addresses } = entry as Record<string, unknown>;
      if (
        Object.keys(entry).some((key) => !["hostname", "port", "addresses"].includes(key)) ||
        typeof hostname !== "string" ||
        normalizeDomain(hostname) !== hostname ||
        hostname.includes(":") ||
        typeof port !== "number" ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !Array.isArray(addresses) ||
        addresses.length === 0 ||
        addresses.length > 64 ||
        !addresses.every(
          (address) => typeof address === "string" && isPrivateCertificateAddress(address),
        )
      ) {
        throw new Error("Invalid internal target");
      }
      const key = `${hostname}:${port}`;
      if (targets.has(key)) throw new Error("Duplicate internal target");
      targets.add(key);
      return {
        hostname,
        port,
        addresses: addresses.map((address) => parseCertificateAddress(address).toString()),
      };
    });
  } catch {
    // Do not put IPs or raw data into error messages or logs.
    throw new AppError("certificate.invalidAllowlist");
  }
}

/**
 * Checks every DNS answer before connecting. Internal exceptions apply only to the specified IPs of
 * the exact host and port; all other targets must stay public.
 */
export function assertCertificateAddressesAllowed(
  target: CertificateTarget,
  addresses: readonly { address: string }[],
  entries: unknown = [],
) {
  const rules = validateInternalTargets(entries);
  const rule = rules.find(
    ({ hostname, port }) => hostname === target.hostname && port === target.port,
  );
  const allowed =
    addresses.length > 0 &&
    addresses.every(({ address }) => {
      try {
        const parsed = parseCertificateAddress(address);
        return rule ? rule.addresses.includes(parsed.toString()) : parsed.range() === "unicast";
      } catch {
        return false;
      }
    });
  if (!allowed) throw new AppError("certificate.addressNotAllowed");
}
