BEGIN;

-- CreateEnum
CREATE TYPE "attribute_data_type" AS ENUM ('TEXT', 'NUMBER', 'BOOLEAN', 'SINGLE_SELECT', 'MULTI_SELECT', 'DATE');

-- CreateTable
CREATE TABLE "attribute_definitions" (
    "id" UUID NOT NULL,
    "key" VARCHAR(64) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deprecated_at" TIMESTAMPTZ(3),

    CONSTRAINT "attribute_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_definition_versions" (
    "id" UUID NOT NULL,
    "definition_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "data_type" "attribute_data_type" NOT NULL,
    "multiline" BOOLEAN NOT NULL DEFAULT false,
    "label_th" VARCHAR(160) NOT NULL,
    "label_en" VARCHAR(160) NOT NULL,
    "help_th" VARCHAR(1000),
    "help_en" VARCHAR(1000),
    "unit_th" VARCHAR(64),
    "unit_en" VARCHAR(64),
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "is_filterable" BOOLEAN NOT NULL DEFAULT false,
    "is_searchable" BOOLEAN NOT NULL DEFAULT false,
    "is_comparable" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "validation" JSONB NOT NULL DEFAULT '{}',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attribute_definition_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_options" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "key" VARCHAR(64) NOT NULL,
    "label_th" VARCHAR(160) NOT NULL,
    "label_en" VARCHAR(160) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attribute_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_type_assignments" (
    "version_id" UUID NOT NULL,
    "property_type_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_attribute_type_assignments" PRIMARY KEY ("version_id","property_type_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_attribute_definitions_key" ON "attribute_definitions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_attribute_definition_versions_number" ON "attribute_definition_versions"("definition_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "uq_attribute_options_version_key" ON "attribute_options"("version_id", "key");

-- CreateIndex
CREATE INDEX "idx_attribute_type_assignments_type_version" ON "attribute_type_assignments"("property_type_id", "version_id");

-- AddForeignKey
ALTER TABLE "attribute_definitions" ADD CONSTRAINT "attribute_definitions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "attribute_definition_versions" ADD CONSTRAINT "attribute_definition_versions_definition_id_fkey" FOREIGN KEY ("definition_id") REFERENCES "attribute_definitions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "attribute_definition_versions" ADD CONSTRAINT "attribute_definition_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "attribute_options" ADD CONSTRAINT "attribute_options_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "attribute_definition_versions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "attribute_type_assignments" ADD CONSTRAINT "attribute_type_assignments_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "attribute_definition_versions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "attribute_type_assignments" ADD CONSTRAINT "attribute_type_assignments_property_type_id_fkey" FOREIGN KEY ("property_type_id") REFERENCES "property_types"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- PostgreSQL checks complement Prisma's relation and uniqueness constraints.
-- Complete type-specific validation and snapshot write policy belong to Nest.
ALTER TABLE "attribute_definitions" ADD CONSTRAINT "chk_attribute_definitions_key_canonical"
    CHECK ("key" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$');

ALTER TABLE "attribute_definition_versions"
    ADD CONSTRAINT "chk_attribute_versions_number" CHECK ("version" > 0),
    ADD CONSTRAINT "chk_attribute_versions_order" CHECK ("sort_order" >= 0),
    ADD CONSTRAINT "chk_attribute_versions_labels" CHECK (
        "label_th" ~ '[^[:space:]]' AND "label_en" ~ '[^[:space:]]'
    ),
    ADD CONSTRAINT "chk_attribute_versions_multiline" CHECK (
        NOT "multiline" OR "data_type" = 'TEXT'
    ),
    ADD CONSTRAINT "chk_attribute_versions_units" CHECK (
        ("unit_th" IS NULL AND "unit_en" IS NULL) OR
        ("unit_th" IS NOT NULL AND "unit_en" IS NOT NULL AND
         "unit_th" ~ '[^[:space:]]' AND "unit_en" ~ '[^[:space:]]')
    ),
    ADD CONSTRAINT "chk_attribute_versions_validation" CHECK (
        jsonb_typeof("validation") = 'object' AND
        octet_length("validation"::text) <= 4096
    );

ALTER TABLE "attribute_options"
    ADD CONSTRAINT "chk_attribute_options_key_canonical" CHECK (
        "key" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
    ),
    ADD CONSTRAINT "chk_attribute_options_labels" CHECK (
        "label_th" ~ '[^[:space:]]' AND "label_en" ~ '[^[:space:]]'
    ),
    ADD CONSTRAINT "chk_attribute_options_order" CHECK ("sort_order" >= 0);

COMMIT;
