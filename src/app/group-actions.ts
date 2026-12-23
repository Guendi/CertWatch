"use server";

import { revalidatePath } from "next/cache";
import { failureReason, writeLog, type AuditContext } from "@/lib/audit";
import { requireActionPermission } from "@/lib/auth";
import { deleteGroupMovingDomains, insertGroup, renameGroupWithDomains } from "@/lib/data/groups";
import { AppError } from "@/lib/i18n/app-error";
import { getTranslator } from "@/lib/i18n/server";
import type { Translator } from "@/lib/i18n/translate";
import { requestContext } from "@/lib/request-context";
import { deleteGroupSchema, groupFormSchema, requiredGroupNameSchema } from "@/lib/schemas/group";
import { actionError } from "@/lib/user-error";
import { parseInput } from "@/lib/validation";
import type { ActionResult } from "@/types/settings";

/** Creates an empty group to which domains can then be assigned. */
export async function createGroup(input: string): Promise<ActionResult> {
  return runGroupAction("group.create.failed", async (context, t) => {
    const { name } = parseInput(groupFormSchema, { name: input });
    await insertGroup(name);
    await writeLog({ ...context, event: "group.created", message: `Group created: ${name}` });
    return t("group.created", { name });
  });
}

/** Renames a group; its domains stay assigned. */
export async function renameGroup(currentName: string, input: string): Promise<ActionResult> {
  return runGroupAction("group.rename.failed", async (context, t) => {
    const { name } = parseInput(groupFormSchema, { name: input });
    const previous = parseInput(requiredGroupNameSchema, currentName);
    if (name === previous) return t("group.unchanged");
    await renameGroupWithDomains(previous, name);
    await writeLog({
      ...context,
      event: "group.renamed",
      message: `Group renamed: ${previous} → ${name}`,
    });
    return t("group.renamed", { name });
  });
}

/**
 * Deletes a group. Its domains are kept without a group or moved to the target group; a target
 * group that does not exist yet is created.
 */
export async function deleteGroup(groupInput: string, targetInput = ""): Promise<ActionResult> {
  return runGroupAction("group.delete.failed", async (context, t) => {
    const name = parseInput(requiredGroupNameSchema, groupInput);
    const { target } = parseInput(deleteGroupSchema(), { target: targetInput });
    if (target === name) throw new AppError("group.sameTarget", undefined, "target");
    const moved = await deleteGroupMovingDomains(name, target);
    const destination = target ? `moved to "${target}"` : "kept without a group";
    await writeLog({
      ...context,
      event: "group.deleted",
      message: `Group deleted: ${name}; ${moved} domains ${destination}.`,
    });
    return target
      ? t("group.deletedMoved", { name, target, count: moved })
      : t("group.deletedUngrouped", { name, count: moved });
  });
}

/** Shared error handling: logs errors and returns understandable messages. */
async function runGroupAction(
  failureEvent: string,
  action: (context: AuditContext, t: Translator) => Promise<string>,
): Promise<ActionResult> {
  const [context, t] = await Promise.all([requestContext(), getTranslator()]);
  try {
    await requireActionPermission("system.manage");
    const success = await action(context, t);
    revalidatePath("/", "layout");
    return { success };
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: failureEvent,
      message: failureReason(error),
    });
    return actionError(error, t("group.saveFailed"), t);
  }
}
