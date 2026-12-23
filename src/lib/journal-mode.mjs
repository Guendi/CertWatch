import Database from "better-sqlite3";

const JOURNAL_MODES = ["wal", "delete"];

/** Reads the journal mode from SQLITE_JOURNAL_MODE; without a value "wal" applies. */
export function journalMode(value = process.env.SQLITE_JOURNAL_MODE) {
  const mode = value?.trim().toLowerCase() || "wal";
  if (!JOURNAL_MODES.includes(mode)) {
    throw new Error(`SQLITE_JOURNAL_MODE must be "wal" or "delete", but is "${value}".`);
  }
  return mode;
}

/**
 * Sets the journal mode permanently in the database file and creates the file if necessary. Must
 * run before web server and scheduler: SQLite only switches without other connections.
 */
export function applyJournalMode(path, mode = journalMode()) {
  const database = new Database(path);
  try {
    // SQLite does not report a refused switch as an error but returns the old mode.
    const active = database.pragma(`journal_mode = ${mode}`, { simple: true });
    if (active !== mode) {
      throw new Error(`SQLite still uses the journal mode "${active}" instead of "${mode}".`);
    }
  } finally {
    database.close();
  }
}
