import { z } from "zod";
import { groupNameSchema, requiredGroupNameSchema } from "./group";

/**
 * Raw domain input. The actual normalization (Punycode, public domain) is left to `normalizeDomain`
 * on the server because it needs Node modules.
 */
export const hostnameInputSchema = z
  .string()
  .trim()
  .min(1, { error: "domain.invalid" })
  .max(2048, { error: "domain.invalid" });

/** If the dialog creates a new group, its name is required; otherwise the group is optional. */
function groupField(creatingGroup: boolean) {
  return creatingGroup ? requiredGroupNameSchema : groupNameSchema;
}

/** Domain dialog when adding: hostname and group. */
export function addDomainSchema(creatingGroup = false) {
  return z.object({ hostname: hostnameInputSchema, groupName: groupField(creatingGroup) });
}

/** Domain dialog when editing: the hostname is fixed, only the group changes. */
export function domainGroupSchema(creatingGroup = false) {
  return z.object({ groupName: groupField(creatingGroup) });
}
