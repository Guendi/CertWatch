import type { Prisma } from "../../generated/prisma/client";
import { db } from "../db";
import { connectGroup } from "../group-name";
import type { Domain } from "@/types/domain";
import type { DbClient } from "./client";

/** Loads all domains (newest first) and converts dates to ISO strings for the browser. */
export async function loadDomains(): Promise<Domain[]> {
  const domains = await db.domain.findMany({ orderBy: { createdAt: "desc" } });
  return domains.map((domain) => ({
    ...domain,
    createdAt: domain.createdAt.toISOString(),
    checkedAt: domain.checkedAt?.toISOString() ?? null,
    validFrom: domain.validFrom?.toISOString() ?? null,
    validUntil: domain.validUntil?.toISOString() ?? null,
  }));
}

/** All domains in alphabetical order, as they appear in the email report. */
export function listDomainsByHostname() {
  return db.domain.findMany({ orderBy: { hostname: "asc" } });
}

/** Only hostname and group; check results do not belong in a backup. */
export function listDomainsForBackup() {
  return db.domain.findMany({
    select: { hostname: true, groupName: true },
    orderBy: { hostname: "asc" },
  });
}

/** A single domain, or all domains without an ID, for a check. */
export function findDomainsToCheck(id?: string) {
  return db.domain.findMany({ where: id ? { id } : undefined });
}

/** Loads domains again after the check so that the new results are available. */
export function findDomainsByIds(ids: string[]) {
  return db.domain.findMany({ where: { id: { in: ids } } });
}

/** Number of all domains, e.g. for the navigation. */
export function countDomains() {
  return db.domain.count();
}

/** Finds a domain by its normalized hostname. */
export function findDomainByHostname(hostname: string) {
  return db.domain.findUnique({ where: { hostname } });
}

/** Finds a domain by its ID. */
export function findDomainById(id: string) {
  return db.domain.findUnique({ where: { id } });
}

/** Creates a domain; a group that does not exist yet is created along with it. */
export function createDomain(hostname: string, groupName: string | null, client: DbClient = db) {
  return client.domain.create({
    data: { hostname, ...(groupName ? { group: connectGroup(groupName) } : {}) },
  });
}

/** Assigns a domain to a group or removes the assignment (empty name). */
export function setDomainGroup(id: string, groupName: string | null) {
  return db.domain.update({
    where: { id },
    data: { group: groupName ? connectGroup(groupName) : { disconnect: true } },
  });
}

/**
 * Stores the result of a check. `updateMany` instead of `update`: if the domain was deleted during
 * the check, the result is dropped without an error.
 */
export async function saveCheckResult(id: string, data: Prisma.DomainUpdateManyMutationInput) {
  await db.domain.updateMany({ where: { id }, data });
}

/** Deletes a domain; an ID that is already deleted is not an error. */
export async function deleteDomainById(id: string) {
  await db.domain.deleteMany({ where: { id } });
}

/** Removes all domains, e.g. before a backup import. */
export async function deleteAllDomains(client: DbClient = db) {
  await client.domain.deleteMany();
}
