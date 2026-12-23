import type { Prisma } from "../../generated/prisma/client";
import { db } from "../db";

/**
 * Prisma client or running transaction. Functions with this parameter can be called on their own or
 * combined with other steps inside `inTransaction`.
 */
export type DbClient = Prisma.TransactionClient;

/** Runs several data operations atomically; if one step fails, everything is rolled back. */
export function inTransaction<T>(work: (tx: DbClient) => Promise<T>) {
  return db.$transaction(work);
}
