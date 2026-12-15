BEGIN;

-- Generated with pinned Prisma 7: additive concurrency counter for existing/new Properties.
ALTER TABLE "properties" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

-- Nest will compare/increment this counter with each real edit and its Audit Event.
-- This constraint protects the stored shape; it is not an edit workflow or automatic increment.
ALTER TABLE "properties" ADD CONSTRAINT "chk_properties_version_positive" CHECK ("version" > 0);

COMMIT;
