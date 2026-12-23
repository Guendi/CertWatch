import type { PermissionGroup } from "../types/permission-group";
import {
  deletePermissionGroup,
  insertPermissionGroup,
  updatePermissionGroup,
  type PermissionGroupRecord,
} from "./data/permission-groups";
import { parsePermissions, serializePermissions } from "./roles";
import {
  permissionGroupIdSchema,
  permissionGroupSchema,
  updatePermissionGroupSchema,
} from "./schemas/permission-group";
import { parseInput } from "./validation";

/** Stored group for the interface, with the parsed permission list. */
export function toPermissionGroup(record: PermissionGroupRecord): PermissionGroup {
  const { id, name, memberCount } = record;
  return { id, name, memberCount, permissions: parsePermissions(record.permissions) };
}

/** Creates a group; a name already in use appears on the field "name". */
export async function createPermissionGroup(input: unknown) {
  const { name, permissions } = parseInput(permissionGroupSchema, input);
  return toPermissionGroup(await insertPermissionGroup(name, serializePermissions(permissions)));
}

/** Changes name and permissions of a group; all members get the permissions immediately. */
export async function changePermissionGroup(input: unknown) {
  const { id, name, permissions } = parseInput(updatePermissionGroupSchema, input);
  return toPermissionGroup(
    await updatePermissionGroup(id, name, serializePermissions(permissions)),
  );
}

/** Deletes a group that has no members left. */
export async function removePermissionGroup(input: unknown) {
  const { id } = parseInput(permissionGroupIdSchema, input);
  return toPermissionGroup(await deletePermissionGroup(id));
}
