import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { databaseUrl } from "./database-url.mjs";

// The global cache prevents additional connections during Next.js hot reloads.
const globalDb = globalThis as unknown as { prisma?: PrismaClient };
/** Shared Prisma client for all server-side database access. */
export const db =
  globalDb.prisma ??
  new PrismaClient({
    adapter: new PrismaBetterSqlite3(
      { url: databaseUrl() },
      // Keep storing timestamps as milliseconds, like the existing ones from Prisma 6.
      { timestampFormat: "unixepoch-ms" },
    ),
  });
if (process.env.NODE_ENV !== "production") globalDb.prisma = db;
