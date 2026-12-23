import { z } from "zod";
import { GROUP_NAME_MAX_LENGTH } from "../group-name";
import { plainTextSchema } from "../validation";

/** Group name as free text (see `plainTextSchema`); empty means "No group". */
export const groupNameSchema = plainTextSchema(GROUP_NAME_MAX_LENGTH, "group.nameTooLong");

/** Like `groupNameSchema`, but requires a name (creating, renaming, new target group). */
export const requiredGroupNameSchema = groupNameSchema.refine((name) => name.length > 0, {
  error: "group.nameRequired",
});

/** Dialog for creating or renaming a group. */
export const groupFormSchema = z.object({ name: requiredGroupNameSchema });

/**
 * Dialog for deleting a group: target of the domains; empty = keep them without a group. If the
 * dialog moves them to a new group, the name of that group is required.
 */
export function deleteGroupSchema(newGroup = false) {
  return z.object({ target: newGroup ? requiredGroupNameSchema : groupNameSchema });
}
