CREATE TABLE "Domain" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "hostname" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkedAt" DATETIME,
  "validFrom" DATETIME,
  "validUntil" DATETIME,
  "issuer" TEXT,
  "trusted" BOOLEAN NOT NULL DEFAULT false,
  "error" TEXT
);
CREATE UNIQUE INDEX "Domain_hostname_key" ON "Domain"("hostname");
