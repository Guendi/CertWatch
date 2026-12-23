/** Maximum length of a group name; applies to forms, server actions and backups. */
export const GROUP_NAME_MAX_LENGTH = 80;

/** Prisma relation to a group that is created if necessary. */
export function connectGroup(name: string) {
  return { connectOrCreate: { where: { name }, create: { name } } };
}
