import { z } from "zod";
import { integerSchema } from "../validation";
import { isPrivateCertificateAddress, parseCertificateAddress } from "../certificate-address";

/** Shared browser/server check: host without URL, optional port and individual private IPs. */
export const internalTargetFormSchema = z.object({
  hostname: z
    .string()
    .trim()
    .min(1, { error: "allowlist.invalidHostname" })
    .max(253, { error: "allowlist.invalidHostname" })
    .refine((value) => !/[:/\\@\s]/.test(value), { error: "allowlist.invalidHostname" }),
  port: z
    .string()
    .trim()
    .transform((value) => value || "443")
    .pipe(integerSchema(1, 65535, "allowlist.invalidPort")),
  addresses: z
    .string()
    .trim()
    .min(1, { error: "allowlist.invalidAddresses" })
    .max(4096, { error: "allowlist.invalidAddresses" })
    .transform((value) => value.split(/[,\s]+/))
    .refine((values) => values.length <= 64 && values.every(isPrivateCertificateAddress), {
      error: "allowlist.invalidAddresses",
    })
    .transform((values) => [
      ...new Set(values.map((value) => parseCertificateAddress(value).toString())),
    ]),
});
