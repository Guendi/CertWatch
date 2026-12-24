"use server";

import { revalidatePath } from "next/cache";
import { failureReason, writeLog } from "@/lib/audit";
import { requireActionPermission } from "@/lib/auth";
import { normalizeDomain } from "@/lib/certificates";
import {
  createDomain,
  deleteDomainById,
  findDomainByHostname,
  findDomainById,
  setDomainGroup,
} from "@/lib/data/domains";
import { describeCheck } from "@/lib/check-summary";
import { getTranslator } from "@/lib/i18n/server";
import { checkDomains } from "@/lib/monitor";
import { requestContext } from "@/lib/request-context";
import { addDomainSchema, domainGroupSchema } from "@/lib/schemas/domain";
import { actionError } from "@/lib/user-error";
import { idSchema, onField, parseInput } from "@/lib/validation";
import type { DomainActionResult } from "@/types/domain";
import type { ActionResult } from "@/types/settings";

/** Saves a new domain, checks its certificate and refreshes the overview. */
export async function addDomain(input: string, groupInput = ""): Promise<DomainActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    await requireActionPermission("domains.manage");
    const form = parseInput(addDomainSchema(), { hostname: input, groupName: groupInput });
    const hostname = onField("hostname", () => normalizeDomain(form.hostname));
    const groupName = form.groupName;
    if (await findDomainByHostname(hostname)) {
      await writeLog({
        ...context,
        level: "error",
        event: "domain.add.failed",
        hostname,
        message: "Domain already exists.",
      });
      return { error: t("domain.duplicate"), field: "hostname" };
    }

    // Save first: even an unreachable domain stays visible together with its check error.
    const domain = await createDomain(hostname, groupName);
    await writeLog({ ...context, event: "domain.added", hostname, message: "Domain added." });
    let warning: string | undefined;
    try {
      await checkDomains(domain.id, context);
    } catch {
      warning = t("domain.checkIncomplete");
    }
    revalidatePath("/", "layout");
    return { success: true, hostname, warning };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "domain.add.failed",
      message: failureReason(error),
    });
    return actionError(error, t("domain.saveFailed"), t);
  }
}

/** Changes the group assignment without checking the certificate again. */
export async function updateDomainGroup(
  id: string,
  groupInput: string,
): Promise<DomainActionResult> {
  const t = await getTranslator();
  try {
    await requireActionPermission("domains.manage");
    const { groupName } = parseInput(domainGroupSchema(), { groupName: groupInput });
    const domain = await setDomainGroup(parseInput(idSchema, id), groupName);
    await writeLog({
      ...(await requestContext()),
      event: "domain.updated",
      hostname: domain.hostname,
      message: groupName ? `Group changed: ${groupName}` : "Group assignment removed.",
    });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    return actionError(error, t("domain.groupSaveFailed"), t);
  }
}

/** Checks a single domain or the whole list in batches of at most five. */
export async function refreshDomains(id?: string): Promise<ActionResult> {
  const t = await getTranslator();
  try {
    await requireActionPermission("domains.check");
    const domainId = parseInput(idSchema.optional(), id);
    return describeCheck(await checkDomains(domainId, await requestContext()), t);
  } catch (error) {
    return actionError(error, t("domains.actionFailed"), t);
  } finally {
    revalidatePath("/", "layout");
  }
}

/** Removes the domain; deleting the same ID repeatedly is allowed as well. */
export async function deleteDomain(id: string) {
  const context = await requestContext();
  try {
    await requireActionPermission("domains.manage");
    const domainId = parseInput(idSchema, id);
    const domain = await findDomainById(domainId);
    await deleteDomainById(domainId);
    await writeLog({
      ...context,
      event: "domain.deleted",
      hostname: domain?.hostname,
      message: "Domain removed.",
    });
    revalidatePath("/", "layout");
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "domain.delete.failed",
      message: failureReason(error),
    });
    throw error;
  }
}
