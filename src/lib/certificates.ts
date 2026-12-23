import tls from "node:tls";
import { resolveAllowedAddress } from "./allowed-address";
import { parseCertificateTarget } from "./certificate-target";
import { AppError } from "./i18n/app-error";
import { storageTranslator } from "./i18n/translate";

// Existing callers still normalize domain input through this module.
export { normalizeDomain } from "./certificate-target";

/**
 * Reads the TLS certificate of a public target or one allowed by an administrator. Connection
 * errors are returned as a storable result instead of an exception.
 */
export async function inspectCertificate(target: string) {
  const checkedAt = new Date();
  try {
    const { hostname, port } = parseCertificateTarget(target);
    const address = await resolveAllowedAddress({ hostname, port });
    return await new Promise<{
      checkedAt: Date;
      validFrom: Date;
      validUntil: Date;
      issuer: string;
      trusted: boolean;
      error: string | null;
    }>((resolve, reject) => {
      // Connect directly to the checked IP: no second DNS lookup when connecting.
      // rejectUnauthorized=false allows reading expired/untrusted certificates. Trust is checked
      // separately through socket.authorized and the hostname.
      const socket = tls.connect({
        host: address,
        servername: hostname,
        port,
        rejectUnauthorized: false,
      });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new AppError("certificate.timeout"));
      }, 10000);
      socket.once("error", (error) => {
        clearTimeout(timer);
        socket.destroy();
        reject(error);
      });
      socket.once("secureConnect", () => {
        try {
          const certificate = socket.getPeerCertificate();
          const validFrom = new Date(certificate.valid_from);
          const validUntil = new Date(certificate.valid_to);
          if (!Number.isFinite(validUntil.getTime()) || !Number.isFinite(validFrom.getTime())) {
            throw new AppError("certificate.invalid");
          }

          // A valid certificate chain alone is not enough: the hostname must match as well.
          const identityError = tls.checkServerIdentity(hostname, certificate);
          const trusted = socket.authorized && !identityError;
          resolve({
            checkedAt,
            validFrom,
            validUntil,
            issuer: String(
              certificate.issuer?.O ||
                certificate.issuer?.CN ||
                storageTranslator("certificate.unknownIssuer"),
            ),
            trusted,
            error: trusted
              ? null
              : identityError?.message ||
                String(socket.authorizationError || storageTranslator("certificate.untrusted")),
          });
        } catch (error) {
          reject(error);
        } finally {
          clearTimeout(timer);
          socket.destroy();
        }
      });
    });
  } catch (error) {
    return {
      checkedAt,
      validFrom: null,
      validUntil: null,
      issuer: null,
      trusted: false,
      error: error instanceof Error ? error.message : storageTranslator("certificate.checkFailed"),
    };
  }
}
