ALTER TABLE "Domain" ADD COLUMN "checkSource" TEXT;
CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "level" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "hostname" TEXT,
  "ipAddress" TEXT,
  "message" TEXT NOT NULL,
  "eventKey" TEXT
);
CREATE UNIQUE INDEX "AuditLog_eventKey_key" ON "AuditLog"("eventKey");
CREATE INDEX "AuditLog_createdAt_id_idx" ON "AuditLog"("createdAt", "id");
CREATE INDEX "AuditLog_level_createdAt_idx" ON "AuditLog"("level", "createdAt");
