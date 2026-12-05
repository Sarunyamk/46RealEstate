BEGIN;

CREATE TYPE "property_type_group" AS ENUM (
    'RESIDENTIAL', 'BUILDING_INVESTMENT', 'COMMERCIAL', 'INDUSTRIAL',
    'HOSPITALITY', 'LAND', 'OTHER'
);

CREATE TABLE "property_types" (
    "id" UUID PRIMARY KEY,
    "key" VARCHAR(64) NOT NULL,
    "group_key" "property_type_group" NOT NULL,
    "name_th" VARCHAR(160) NOT NULL,
    "name_en" VARCHAR(160) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "archived_at" TIMESTAMPTZ(3),
    CONSTRAINT "uq_property_types_key" UNIQUE ("key"),
    CONSTRAINT "property_types_created_by_id_fkey" FOREIGN KEY ("created_by_id")
        REFERENCES "internal_users" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "chk_property_types_key_canonical" CHECK ("key" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'),
    CONSTRAINT "chk_property_types_labels_not_blank" CHECK (
        "name_th" ~ '[^[:space:]]' AND "name_en" ~ '[^[:space:]]'
    )
);

COMMIT;
