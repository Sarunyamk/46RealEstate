BEGIN;

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "building_id" UUID,
ADD COLUMN     "direct_project_id" UUID;

-- CreateIndex
CREATE INDEX "idx_properties_building_id" ON "properties"("building_id");

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_direct_project_id_fkey" FOREIGN KEY ("direct_project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- A Property's Project is either direct or derived through Building, never duplicated.
ALTER TABLE "properties" ADD CONSTRAINT "chk_properties_exclusive_context"
    CHECK ("direct_project_id" IS NULL OR "building_id" IS NULL);

-- Capture the migration schema, including isolated upgrade-test schemas.
-- This value-preserving write is intentional: a row lock alone does not invalidate
-- a stale RepeatableRead snapshot in a concurrent Building reparent transaction.
-- It changes the row version without changing business fields or updated_at.
CREATE FUNCTION "fence_property_building_context"() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW."building_id" IS NOT DISTINCT FROM OLD."building_id" THEN
            RETURN NEW;
        END IF;
    END IF;
    IF NEW."building_id" IS NOT NULL THEN
        UPDATE "buildings" SET "project_id" = "project_id" WHERE "id" = NEW."building_id";
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_properties_building_context_fence"
BEFORE INSERT OR UPDATE OF "building_id" ON "properties" FOR EACH ROW
EXECUTE FUNCTION "fence_property_building_context"();

CREATE FUNCTION "enforce_referenced_building_project"() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF NEW."project_id" IS DISTINCT FROM OLD."project_id"
        AND EXISTS (SELECT 1 FROM "properties" WHERE "building_id" = OLD."id") THEN
        RAISE EXCEPTION 'Referenced Building Project cannot change'
            USING ERRCODE = '23514', CONSTRAINT = 'chk_buildings_referenced_project_immutable';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_buildings_referenced_project_immutable"
BEFORE UPDATE OF "project_id" ON "buildings" FOR EACH ROW
EXECUTE FUNCTION "enforce_referenced_building_project"();

COMMIT;
