BEGIN;

-- Generated with pinned Prisma 7.10.1, followed by reviewed PostgreSQL guards.
CREATE TABLE "property_attribute_values" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "definition_id" UUID NOT NULL,
    "definition_version_id" UUID NOT NULL,
    "value" JSONB NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "retired_at" TIMESTAMPTZ(3),
    CONSTRAINT "property_attribute_values_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_property_attribute_values_history"
    ON "property_attribute_values"("property_id", "definition_id", "created_at");
CREATE UNIQUE INDEX "uq_attribute_definition_versions_identity"
    ON "attribute_definition_versions"("id", "definition_id");
ALTER TABLE "property_attribute_values"
    ADD CONSTRAINT "property_attribute_values_property_id_fkey"
        FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    ADD CONSTRAINT "property_attribute_values_definition_version_id_definition_fkey"
        FOREIGN KEY ("definition_version_id", "definition_id") REFERENCES "attribute_definition_versions"("id", "definition_id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    ADD CONSTRAINT "property_attribute_values_created_by_id_fkey"
        FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    ADD CONSTRAINT "chk_property_attribute_values_times" CHECK (
        "updated_at" >= "created_at" AND
        ("retired_at" IS NULL OR ("retired_at" >= "created_at" AND "updated_at" = "retired_at"))
    ),
    -- Structural envelope only. Nest owns exact data-type/options/range/date validation.
    -- NUMBER is an exact decimal string; DATE is a date-only string; missing is no row.
    ADD CONSTRAINT "chk_property_attribute_values_payload" CHECK (
        octet_length("value"::text) <= 65536 AND
        CASE jsonb_typeof("value")
            WHEN 'string' THEN true
            WHEN 'boolean' THEN true
            WHEN 'array' THEN jsonb_array_length("value") <= 50
                AND NOT jsonb_path_exists("value", 'strict $[*] ? (@.type() != "string")')
            ELSE false
        END
    );

-- Prisma DSL does not own this partial index: retain it in SQL and test it.
CREATE UNIQUE INDEX "uq_property_attribute_values_current"
    ON "property_attribute_values"("property_id", "definition_id") WHERE "retired_at" IS NULL;

CREATE FUNCTION guard_property_attribute_value_history() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
DECLARE
    subject_type uuid;
    subject_archived timestamptz;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Property Attribute Value history cannot be deleted' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'UPDATE' THEN
        IF OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL OR
            (to_jsonb(NEW) - 'retired_at' - 'updated_at') IS DISTINCT FROM
            (to_jsonb(OLD) - 'retired_at' - 'updated_at') THEN
            RAISE EXCEPTION 'Property Attribute Value payload and retired history are immutable' USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.retired_at IS NOT NULL THEN
        RAISE EXCEPTION 'A new Property Attribute Value must be current' USING ERRCODE = '23514';
    END IF;
    -- These guards need a fresh statement snapshot after the subject lock. Match
    -- Catalog's explicit ReadCommitted write boundary; fail closed at snapshot isolation.
    IF current_setting('transaction_isolation') NOT IN ('read committed', 'read uncommitted') THEN
        RAISE EXCEPTION 'Property Attribute Value writes require ReadCommitted isolation' USING ERRCODE = '23514';
    END IF;
    -- Serialize intake with type changes/archive; application still takes actor/session locks first.
    SELECT property_type_id, archived_at INTO subject_type, subject_archived
        FROM properties WHERE id = NEW.property_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Property Attribute Value subject does not exist' USING ERRCODE = '23503';
    END IF;
    IF subject_archived IS NOT NULL OR NOT EXISTS (
        SELECT 1 FROM attribute_type_assignments
        WHERE version_id = NEW.definition_version_id AND property_type_id = subject_type
    ) THEN
        RAISE EXCEPTION 'Property Attribute Value requires an active subject and applicable definition version' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_property_attribute_values_history"
    BEFORE INSERT OR UPDATE OR DELETE ON "property_attribute_values"
    FOR EACH ROW EXECUTE FUNCTION guard_property_attribute_value_history();

-- This guard rejects invalid writes; Nest must retire non-applicable values atomically
-- with its authorized/versioned type change and Audit. It does not migrate values itself.
CREATE FUNCTION guard_property_type_attribute_values() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF NEW.property_type_id IS DISTINCT FROM OLD.property_type_id AND
        current_setting('transaction_isolation') NOT IN ('read committed', 'read uncommitted') THEN
        RAISE EXCEPTION 'Property type changes require ReadCommitted isolation' USING ERRCODE = '23514';
    END IF;
    IF NEW.property_type_id IS DISTINCT FROM OLD.property_type_id AND EXISTS (
        SELECT 1 FROM property_attribute_values v
        WHERE v.property_id = OLD.id AND v.retired_at IS NULL AND NOT EXISTS (
            SELECT 1 FROM attribute_type_assignments a
            WHERE a.version_id = v.definition_version_id AND a.property_type_id = NEW.property_type_id
        )
    ) THEN
        RAISE EXCEPTION 'Retire non-applicable Property Attribute Values before changing type' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_properties_attribute_type_guard"
    BEFORE UPDATE OF "property_type_id" ON "properties"
    FOR EACH ROW EXECUTE FUNCTION guard_property_type_attribute_values();

COMMIT;
