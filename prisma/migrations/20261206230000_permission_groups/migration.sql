-- Permissions are no longer granted per user but per group.

-- CreateTable
CREATE TABLE "PermissionGroup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "permissions" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "PermissionGroup_name_key" ON "PermissionGroup"("name");

-- AlterTable
ALTER TABLE "User" ADD COLUMN "groupId" TEXT REFERENCES "PermissionGroup" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Previous individual permissions of non-administrators become groups: one group per
-- existing combination, so that nobody gains or loses any permission.
INSERT INTO "PermissionGroup" ("id", "name", "permissions")
SELECT 'migrated-read-only', 'Read only', ''
WHERE EXISTS (SELECT 1 FROM "User" WHERE "role" <> 'admin' AND "permissions" = '');

INSERT INTO "PermissionGroup" ("id", "name", "permissions")
SELECT 'migrated-' || "number", 'Group ' || "number", "permissions"
FROM (
    SELECT "permissions", ROW_NUMBER() OVER (ORDER BY "permissions") AS "number"
    FROM (SELECT DISTINCT "permissions" FROM "User" WHERE "role" <> 'admin' AND "permissions" <> '')
);

UPDATE "User"
SET "groupId" = (SELECT "id" FROM "PermissionGroup" WHERE "PermissionGroup"."permissions" = "User"."permissions")
WHERE "role" <> 'admin';

-- AlterTable
ALTER TABLE "User" DROP COLUMN "permissions";
