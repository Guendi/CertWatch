import dns from "node:dns/promises";
import { assertCertificateAddressesAllowed } from "./certificate-allowlist";
import type { CertificateTarget } from "./certificate-target";
import { listInternalCertificateTargets } from "./data/certificate-targets";

/**
 * Resolves a target and returns the checked address: public, or allowed under "Internal targets".
 * Callers connect directly to this address so that a second DNS lookup cannot point to a different,
 * unchecked target.
 */
export async function resolveAllowedAddress(target: CertificateTarget) {
  const addresses = await dns.lookup(target.hostname, { all: true });
  const rules = await listInternalCertificateTargets();
  assertCertificateAddressesAllowed(
    target,
    addresses,
    rules.map(({ hostname, port, addresses }) => ({ hostname, port, addresses })),
  );
  return addresses[0].address;
}
