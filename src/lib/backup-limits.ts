import type { MessageKey } from "./i18n/messages/en";

/** Maximum size of a backup file; browser and server check the same limit. */
export const BACKUP_MAX_BYTES = 5_000_000;

/** Translation key of the message shown when the backup file exceeds the maximum size. */
export const BACKUP_TOO_LARGE_KEY = "backup.tooLarge" satisfies MessageKey;

/** Checks the file size without reading the content. */
export function exceedsBackupLimit(file: Pick<File, "size">) {
  return file.size > BACKUP_MAX_BYTES;
}
