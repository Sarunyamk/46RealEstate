BEGIN;
INSERT INTO "capabilities" ("key", "updated_at")
VALUES ('property.schema.manage', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_capabilities" ("role_id", "capability_key")
SELECT "id", 'property.schema.manage' FROM "roles"
WHERE "key" IN ('superadmin', 'admin', 'manager')
ON CONFLICT ("role_id", "capability_key") DO NOTHING;
COMMIT;
