-- Expiry date of the Microsoft client secret and time of the last warning email about it.
ALTER TABLE "Settings" ADD COLUMN "microsoftSecretExpiresAt" DATETIME;
ALTER TABLE "Settings" ADD COLUMN "microsoftSecretWarnedAt" DATETIME;
