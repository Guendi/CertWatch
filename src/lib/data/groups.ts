import { db } from "../db";
import { AppError } from "../i18n/app-error";
import { inTransaction, type DbClient } from "./client";

/** Group with its number of assigned domains for the group management. */
export interface GroupSummary {
  name: string;
  domainCount: number;
}

/** All group names in alphabetical order, e.g. for the selection in the domain form. */
export async function listGroupNames() {
  const groups = await db.domainGroup.findMany({ orderBy: { name: "asc" } });
  return groups.map((group) => group.name);
}

/** All groups in alphabetical order with their number of domains. */
export async function listGroupSummaries(): Promise<GroupSummary[]> {
  const groups = await db.domainGroup.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { domains: true } } },
  });
  return groups.map((group) => ({ name: group.name, domainCount: group._count.domains }));
}

/** Creates an empty group; an existing name is reported on the field. */
export async function insertGroup(name: string) {
  if (await db.domainGroup.findUnique({ where: { name } }))
    throw new AppError("group.exists", { name }, "name");
  await db.domainGroup.create({ data: { name } });
}

/**
 * Renames a group. The name is the primary key; domains are reassigned explicitly instead of
 * relying on ON UPDATE CASCADE.
 */
export async function renameGroupWithDomains(previous: string, name: string) {
  await inTransaction(async (tx) => {
    if (!(await tx.domainGroup.findUnique({ where: { name: previous } })))
      throw new AppError("group.missing");
    if (await tx.domainGroup.findUnique({ where: { name } }))
      throw new AppError("group.exists", { name }, "name");
    await tx.domainGroup.create({ data: { name } });
    await tx.domain.updateMany({ where: { groupName: previous }, data: { groupName: name } });
    await tx.domainGroup.delete({ where: { name: previous } });
  });
}

/**
 * Deletes a group and moves its domains to the target group (created if necessary) or keeps them
 * without a group. Returns the number of moved domains.
 */
export function deleteGroupMovingDomains(name: string, target: string) {
  return inTransaction(async (tx) => {
    if (!(await tx.domainGroup.findUnique({ where: { name } })))
      throw new AppError("group.missing");
    if (target)
      await tx.domainGroup.upsert({
        where: { name: target },
        create: { name: target },
        update: {},
      });
    const { count } = await tx.domain.updateMany({
      where: { groupName: name },
      data: { groupName: target || null },
    });
    await tx.domainGroup.delete({ where: { name } });
    return count;
  });
}

/** Removes all groups, e.g. before a backup import. */
export async function deleteAllGroups(client: DbClient = db) {
  await client.domainGroup.deleteMany();
}
