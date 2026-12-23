"use server";

import { writeLog, type AuditContext } from "@/lib/audit";
import type { Translator } from "@/lib/i18n/translate";
import {
  changePermissionGroup,
  createPermissionGroup,
  removePermissionGroup,
} from "@/lib/permission-groups";
import { runAdminAction } from "@/lib/run-admin-action";
import type { AuthUser } from "@/types/auth";
import type { ActionResult } from "@/types/settings";

/** Creates a permission group; administrators only. */
export async function createPermissionGroupAction(input: unknown): Promise<ActionResult> {
  return runGroupAction("permissionGroup.create.failed", async (context, t, admin) => {
    const group = await createPermissionGroup(input);
    await writeLog({
      ...context,
      event: "permissionGroup.created",
      message: `Permission group created: ${group.name} by ${admin.username}`,
    });
    return t("permissionGroup.created", { name: group.name });
  });
}

/** Changes a group's name and permissions; its members receive them immediately. */
export async function updatePermissionGroupAction(input: unknown): Promise<ActionResult> {
  return runGroupAction("permissionGroup.update.failed", async (context, t, admin) => {
    const group = await changePermissionGroup(input);
    await writeLog({
      ...context,
      event: "permissionGroup.changed",
      message: `Permission group changed: ${group.name} (${group.permissions.join(", ") || "read only"}) by ${admin.username}`,
    });
    return t("permissionGroup.saved", { name: group.name });
  });
}

/** Deletes a group without members; administrators only. */
export async function deletePermissionGroupAction(input: unknown): Promise<ActionResult> {
  return runGroupAction("permissionGroup.delete.failed", async (context, t, admin) => {
    const group = await removePermissionGroup(input);
    await writeLog({
      ...context,
      event: "permissionGroup.deleted",
      message: `Permission group deleted: ${group.name} by ${admin.username}`,
    });
    return t("permissionGroup.deleted", { name: group.name });
  });
}

/** Permission check, error logging and page refresh for group management. */
function runGroupAction(
  failureEvent: string,
  action: (context: AuditContext, t: Translator, admin: AuthUser) => Promise<string>,
): Promise<ActionResult> {
  return runAdminAction(
    {
      failureEvent,
      failureMessageKey: "permissionGroup.saveFailed",
      // The user list also shows the group name and permissions.
      revalidate: ["/permission-groups", "/users"],
    },
    action,
  );
}
