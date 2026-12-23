ALTER TABLE "Settings" ADD COLUMN "scheduleFrequency" TEXT NOT NULL DEFAULT 'daily';
ALTER TABLE "Settings" ADD COLUMN "scheduleWeekday" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Settings" ADD COLUMN "scheduleTime" TEXT NOT NULL DEFAULT '00:00';
ALTER TABLE "Settings" ADD COLUMN "scheduleTimezone" TEXT NOT NULL DEFAULT 'Europe/Zurich';
ALTER TABLE "Settings" DROP COLUMN "intervalMinutes";
UPDATE "Settings" SET "nextRunAt" = NULL;
