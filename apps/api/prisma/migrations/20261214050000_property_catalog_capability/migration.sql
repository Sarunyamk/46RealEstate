BEGIN;
INSERT INTO "capabilities" ("key", "updated_at")
VALUES ('property.catalog.manage', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_capabilities" ("role_id", "capability_key")
SELECT "id", 'property.catalog.manage' FROM "roles"
WHERE "key" IN ('superadmin', 'admin', 'manager')
ON CONFLICT ("role_id", "capability_key") DO NOTHING;
COMMIT;
