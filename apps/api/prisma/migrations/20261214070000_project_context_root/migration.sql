BEGIN;

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "project_code" VARCHAR(11) NOT NULL,
    "name_th" VARCHAR(160) NOT NULL,
    "name_en" VARCHAR(160) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "archived_at" TIMESTAMPTZ(3),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_projects_project_code" ON "projects"("project_code");

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Prisma cannot express these domain checks or the immutable attribution trigger.
ALTER TABLE "projects"
    ADD CONSTRAINT "chk_projects_code_format" CHECK ("project_code" ~ '^PJ-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$'),
    ADD CONSTRAINT "chk_projects_name_th_not_blank" CHECK ("name_th" ~ '[^[:space:]]'),
    ADD CONSTRAINT "chk_projects_name_en_not_blank" CHECK ("name_en" ~ '[^[:space:]]');

CREATE FUNCTION "enforce_projects_immutable_identity"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
        OR NEW."project_code" IS DISTINCT FROM OLD."project_code"
        OR NEW."created_by_id" IS DISTINCT FROM OLD."created_by_id"
        OR NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
        RAISE EXCEPTION 'Project identity and creator attribution are immutable'
            USING ERRCODE = '23514', CONSTRAINT = 'chk_projects_immutable_identity';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_projects_immutable_identity"
BEFORE UPDATE ON "projects" FOR EACH ROW
EXECUTE FUNCTION "enforce_projects_immutable_identity"();

COMMIT;
