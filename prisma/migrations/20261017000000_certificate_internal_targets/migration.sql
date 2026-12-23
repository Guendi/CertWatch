-- Stores internal TLS targets separately so that domain backups never change network permissions.
CREATE TABLE "CertificateInternalTarget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hostname" TEXT NOT NULL,
    "port" INTEGER NOT NULL DEFAULT 443,
    "addresses" TEXT NOT NULL,
    CONSTRAINT "CertificateInternalTarget_port_range" CHECK ("port" BETWEEN 1 AND 65535)
);

CREATE UNIQUE INDEX "CertificateInternalTarget_hostname_port_key"
ON "CertificateInternalTarget"("hostname", "port");
