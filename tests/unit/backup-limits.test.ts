import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKUP_MAX_BYTES, exceedsBackupLimit } from "../../src/lib/backup-limits";

test("A backup exactly at the size limit is allowed, one more byte is not", () => {
  assert.equal(exceedsBackupLimit({ size: BACKUP_MAX_BYTES }), false);
  assert.equal(exceedsBackupLimit({ size: BACKUP_MAX_BYTES + 1 }), true);
});
