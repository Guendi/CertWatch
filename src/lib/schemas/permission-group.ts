import { z } from "zod";
import { GRANTABLE_PERMISSIONS } from "../roles";
import { idSchema, plainTextSchema } from "../validation";

/** Maximum length of the name of a permission group. */
export const PERMISSION_GROUP_NAME_MAX_LENGTH = 60;

/** Name of the group as free text (see `plainTextSchema`); it must not be empty. */
const permissionGroupNameSchema = plainTextSchema(
  PERMISSION_GROUP_NAME_MAX_LENGTH,
  "permissionGroup.nameTooLong",
).refine((name) => name.length > 0, { error: "permissionGroup.nameRequired" });

/** Permissions of a group; unknown values come from manipulated requests. */
const permissionsSchema = z.array(
  z.enum(GRANTABLE_PERMISSIONS, { error: "permissionGroup.permissionInvalid" }),
);

/** Dialog for creating a permission group. */
export const permissionGroupSchema = z.object({
  name: permissionGroupNameSchema,
  permissions: permissionsSchema,
});

/** Dialog for editing a permission group. */
export const updatePermissionGroupSchema = permissionGroupSchema.extend({ id: idSchema });

/** Actions that only name a group: deleting. */
export const permissionGroupIdSchema = z.object({ id: idSchema });
