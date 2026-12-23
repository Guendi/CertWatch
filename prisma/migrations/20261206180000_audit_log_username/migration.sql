-- Username of the person who triggered the log entry; existing entries stay without a value.
ALTER TABLE "AuditLog" ADD COLUMN "username" TEXT;
