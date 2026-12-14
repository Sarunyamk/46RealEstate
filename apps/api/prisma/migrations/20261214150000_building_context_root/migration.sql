BEGIN;

-- CreateTable
CREATE TABLE "buildings" (
    "id" UUID NOT NULL,
    "building_code" VARCHAR(11) NOT NULL,
    "name_th" VARCHAR(160) NOT NULL,
    "name_en" VARCHAR(160) NOT NULL,
    "project_id" UUID,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "archived_at" TIMESTAMPTZ(3),

    CONSTRAINT "buildings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_buildings_building_code" ON "buildings"("building_code");

-- AddForeignKey
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Prisma DSL does not express these domain checks or immutable attribution.
ALTER TABLE "buildings"
    ADD CONSTRAINT "chk_buildings_code_format" CHECK ("building_code" ~ '^BL-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$'),
    ADD CONSTRAINT "chk_buildings_name_th_not_blank" CHECK ("name_th" ~ '[^[:space:]]'),
    ADD CONSTRAINT "chk_buildings_name_en_not_blank" CHECK ("name_en" ~ '[^[:space:]]');

CREATE FUNCTION "enforce_buildings_immutable_identity"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
        OR NEW."building_code" IS DISTINCT FROM OLD."building_code"
        OR NEW."created_by_id" IS DISTINCT FROM OLD."created_by_id"
        OR NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
        RAISE EXCEPTION 'Building identity and creator attribution are immutable'
            USING ERRCODE = '23514', CONSTRAINT = 'chk_buildings_immutable_identity';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_buildings_immutable_identity"
BEFORE UPDATE ON "buildings" FOR EACH ROW
EXECUTE FUNCTION "enforce_buildings_immutable_identity"();

COMMIT;
