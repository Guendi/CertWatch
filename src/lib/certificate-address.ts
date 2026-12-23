import ipaddr from "ipaddr.js";

/** Normalizes IP addresses including IPv4-mapped IPv6; scope IDs stay blocked. */
export function parseCertificateAddress(address: string) {
  if (address.includes("%")) throw new Error("Scoped IP address");
  return ipaddr.process(address);
}

/** Only RFC 1918 and IPv6 ULA addresses may be stored as internal IP exceptions. */
export function isPrivateCertificateAddress(address: string) {
  try {
    const range = parseCertificateAddress(address).range();
    return range === "private" || range === "uniqueLocal";
  } catch {
    return false;
  }
}
