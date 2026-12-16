BEGIN;

-- Additive concurrency counter generated with pinned Prisma 7; existing Projects read as version 1.
ALTER TABLE "projects" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

-- Shape protection only. Nest will own compare/increment, authorization and atomic Audit.
ALTER TABLE "projects" ADD CONSTRAINT "chk_projects_version_positive" CHECK ("version" > 0);

COMMIT;
