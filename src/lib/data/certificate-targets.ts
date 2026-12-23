import { db } from "../db";
import { validateInternalTargets } from "../certificate-allowlist";
import { AppError } from "../i18n/app-error";
import type {
  InternalCertificateTarget,
  StoredCertificateTarget,
} from "../../types/certificate-target";

/**
 * Loads the current internal targets without a cache; new checks see UI changes without a restart.
 */
export async function listInternalCertificateTargets(): Promise<StoredCertificateTarget[]> {
  const rows = await db.certificateInternalTarget.findMany({
    orderBy: [{ hostname: "asc" }, { port: "asc" }],
  });
  return rows.map(({ id, hostname, port, addresses }) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(addresses);
    } catch {
      throw new AppError("certificate.invalidAllowlist");
    }
    const [target] = validateInternalTargets([{ hostname, port, addresses: parsed }]);
    return { id, ...target };
  });
}

/** Creates or changes an internal target; the database prevents duplicate host/port pairs. */
export async function saveInternalCertificateTarget(
  target: InternalCertificateTarget,
  id?: string,
) {
  const [validated] = validateInternalTargets([target]);
  const data = { ...validated, addresses: JSON.stringify(validated.addresses) };
  try {
    if (id) await db.certificateInternalTarget.update({ where: { id }, data });
    else await db.certificateInternalTarget.create({ data });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002")
      throw new AppError("allowlist.duplicate", undefined, "hostname");
    throw error;
  }
}

/** Removes only the selected internal target; domains and check results are kept. */
export async function deleteInternalCertificateTarget(id: string) {
  await db.certificateInternalTarget.deleteMany({ where: { id } });
}
