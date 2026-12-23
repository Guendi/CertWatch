-- The worker reports its availability independently of due checks.
ALTER TABLE "Settings" ADD COLUMN "schedulerHeartbeatAt" DATETIME;
