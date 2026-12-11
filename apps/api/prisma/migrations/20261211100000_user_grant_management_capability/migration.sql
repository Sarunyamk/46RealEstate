BEGIN;
INSERT INTO "capabilities" ("key", "updated_at")
VALUES ('user.grant.manage', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_capabilities" ("role_id", "capability_key")
SELECT "id", 'user.grant.manage' FROM "roles"
WHERE "key" IN ('superadmin', 'admin')
ON CONFLICT ("role_id", "capability_key") DO NOTHING;
COMMIT;
