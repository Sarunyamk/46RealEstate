BEGIN;

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "property_code" VARCHAR(64) NOT NULL,
    "internal_name" VARCHAR(160) NOT NULL,
    "property_type_id" UUID NOT NULL,
    "legacy_reference" VARCHAR(160),
    "area_sqm" DECIMAL(18,6),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "archived_at" TIMESTAMPTZ(3),

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_properties_property_code" ON "properties"("property_code");

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_property_type_id_fkey" FOREIGN KEY ("property_type_id") REFERENCES "property_types"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Prisma schema cannot represent these domain checks or the immutable identity trigger.
ALTER TABLE "properties"
    ADD CONSTRAINT "chk_properties_code_not_blank" CHECK ("property_code" ~ '^[^[:space:]]+$'),
    ADD CONSTRAINT "chk_properties_name_not_blank" CHECK ("internal_name" ~ '[^[:space:]]'),
    ADD CONSTRAINT "chk_properties_legacy_reference_not_blank" CHECK (
        "legacy_reference" IS NULL OR "legacy_reference" ~ '[^[:space:]]'
    ),
    ADD CONSTRAINT "chk_properties_area_positive_finite" CHECK (
        "area_sqm" IS NULL OR ("area_sqm" > 0 AND "area_sqm" <> 'NaN'::numeric)
    );

CREATE FUNCTION "enforce_properties_immutable_identity"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
        OR NEW."property_code" IS DISTINCT FROM OLD."property_code"
        OR NEW."created_by_id" IS DISTINCT FROM OLD."created_by_id"
        OR NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
        RAISE EXCEPTION 'Property identity and creator attribution are immutable'
            USING ERRCODE = '23514', CONSTRAINT = 'chk_properties_immutable_identity';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_properties_immutable_identity"
BEFORE UPDATE ON "properties" FOR EACH ROW
EXECUTE FUNCTION "enforce_properties_immutable_identity"();

COMMIT;
