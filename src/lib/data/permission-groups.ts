import { db } from "../db";
import { AppError } from "../i18n/app-error";
import { inTransaction } from "./client";

/** Stored permission group with its number of members. */
export interface PermissionGroupRecord {
  id: string;
  name: string;
  /** Stored comma-separated; `parsePermissions` turns it into the list. */
  permissions: string;
  memberCount: number;
}

const GROUP_FIELDS = {
  id: true,
  name: true,
  permissions: true,
  _count: { select: { users: true } },
} as const;

interface GroupRow {
  id: string;
  name: string;
  permissions: string;
  _count: { users: number };
}

function toRecord({ _count, ...group }: GroupRow): PermissionGroupRecord {
  return { ...group, memberCount: _count.users };
}

function hasErrorCode(error: unknown, code: string): error is { code: string } {
  return !!error && typeof error === "object" && "code" in error && error.code === code;
}

/**
 * Translates database errors into application errors: the name is unique, the group may be missing.
 */
function groupError(error: unknown): unknown {
  if (hasErrorCode(error, "P2002"))
    return new AppError("permissionGroup.nameExists", undefined, "name");
  if (hasErrorCode(error, "P2025")) return new AppError("permissionGroup.missing");
  return error;
}

/** All groups in alphabetical order so that lists and select fields are ordered the same way. */
export async function listPermissionGroups(): Promise<PermissionGroupRecord[]> {
  const groups = await db.permissionGroup.findMany({
    orderBy: { name: "asc" },
    select: GROUP_FIELDS,
  });
  return groups.map(toRecord);
}

/** Creates a group; a name already in use is reported on the field "name". */
export async function insertPermissionGroup(name: string, permissions: string) {
  try {
    return toRecord(
      await db.permissionGroup.create({ data: { name, permissions }, select: GROUP_FIELDS }),
    );
  } catch (error) {
    throw groupError(error);
  }
}

/** Changes name and permissions; they apply to all members immediately. */
export async function updatePermissionGroup(id: string, name: string, permissions: string) {
  try {
    return toRecord(
      await db.permissionGroup.update({
        where: { id },
        data: { name, permissions },
        select: GROUP_FIELDS,
      }),
    );
  } catch (error) {
    throw groupError(error);
  }
}

/**
 * Deletes a group without members. The check runs inside the transaction, and the foreign key
 * additionally prevents a group assigned at the same moment from disappearing.
 */
export function deletePermissionGroup(id: string): Promise<PermissionGroupRecord> {
  return inTransaction(async (tx) => {
    const row = await tx.permissionGroup.findUnique({ where: { id }, select: GROUP_FIELDS });
    if (!row) throw new AppError("permissionGroup.missing");
    const group = toRecord(row);
    if (group.memberCount > 0)
      throw new AppError("permissionGroup.inUse", { count: group.memberCount });
    await tx.permissionGroup.delete({ where: { id } });
    return group;
  });
}
