BEGIN;

ALTER TABLE "audit_events" ADD COLUMN "target_role_key" VARCHAR(64);

-- Establish the historical role before the account role change endpoint is introduced.
UPDATE "audit_events" AS event
SET "target_role_key" = role."key"
FROM "internal_users" AS account
JOIN "roles" AS role ON role."id" = account."role_id"
WHERE event."target_type" = 'InternalUser' AND event."target_id" = account."id";

INSERT INTO "capabilities" ("key", "updated_at")
VALUES ('user.role.manage', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_capabilities" ("role_id", "capability_key")
SELECT "id", 'user.role.manage'
FROM "roles"
WHERE "key" IN ('admin', 'superadmin')
ON CONFLICT ("role_id", "capability_key") DO NOTHING;

COMMIT;
