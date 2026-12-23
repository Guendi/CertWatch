import "dotenv/config";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { databaseUrl } from "../src/lib/database-url.mjs";
import { applyJournalMode } from "../src/lib/journal-mode.mjs";

// Creates the SQLite file before the migration; existing data is kept.
// As with Prisma, relative paths refer to the directory of the schema file.
const path = databaseUrl().slice(5);
mkdirSync(dirname(path), { recursive: true });
applyJournalMode(path);
