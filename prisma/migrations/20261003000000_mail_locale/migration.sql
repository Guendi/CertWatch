-- Language of warning and report emails; existing installations keep German.
ALTER TABLE "Settings" ADD COLUMN "mailLocale" TEXT NOT NULL DEFAULT 'de';
