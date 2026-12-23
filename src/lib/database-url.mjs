import { isAbsolute, resolve } from "node:path";

// Relative SQLite paths are still resolved against the prisma directory.
/** Validates SQLite URLs and consistently resolves relative paths in the Prisma directory. */
export function databaseUrl(url = process.env.DATABASE_URL ?? "file:./dev.db") {
  if (!url.startsWith("file:") || !url.slice(5)) {
    throw new Error("DATABASE_URL must point to a local SQLite file.");
  }
  const file = url.slice(5);
  return `file:${isAbsolute(file) ? file : resolve("prisma", file)}`;
}
