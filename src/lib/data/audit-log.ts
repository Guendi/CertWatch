import type { Prisma } from "../../generated/prisma/client";
import { db } from "../db";

/** Filter of the log view; empty values do not restrict. */
export interface LogFilter {
  level?: string;
  source?: string;
  /** Free text over domain, username, IP address, message and event name. */
  query?: string;
}

/** Translates the filter into a Prisma condition. */
function logWhere({ level, source, query }: LogFilter): Prisma.AuditLogWhereInput {
  return {
    level,
    source,
    ...(query
      ? {
          OR: [
            { hostname: { contains: query } },
            { username: { contains: query } },
            { ipAddress: { contains: query } },
            { message: { contains: query } },
            { event: { contains: query } },
          ],
        }
      : {}),
  };
}

/** Stores an entry; with `eventKey` there is only one entry per key. */
export async function insertLogEntry(data: Prisma.AuditLogCreateInput) {
  if (data.eventKey) {
    await db.auditLog.upsert({ where: { eventKey: data.eventKey }, create: data, update: {} });
  } else {
    await db.auditLog.create({ data });
  }
}

/** Number of entries that match the filter. */
export function countLogs(filter: LogFilter = {}) {
  return db.auditLog.count({ where: logWhere(filter) });
}

/** One page of matching entries, newest first; the ID orders simultaneous entries. */
export function listLogs(filter: LogFilter, { skip, take }: { skip: number; take: number }) {
  return db.auditLog.findMany({
    where: logWhere(filter),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
  });
}

/** Deletes one entry, or all entries without an ID; returns the number of deleted entries. */
export async function deleteLogEntries(id?: string) {
  const { count } = await db.auditLog.deleteMany({ where: id === undefined ? {} : { id } });
  return count;
}

/** Deletes all entries created before the cutoff date. */
export async function deleteLogsBefore(cutoff: Date) {
  await db.auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
}
