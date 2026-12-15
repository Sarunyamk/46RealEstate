BEGIN;

-- Additive columns generated with pinned Prisma 7. Unknown facts remain NULL.
ALTER TABLE "properties" ADD COLUMN "bathrooms" INTEGER,
ADD COLUMN "bedrooms" INTEGER,
ADD COLUMN "floor_label" VARCHAR(32);

-- Prisma's schema DSL does not represent these CHECK constraints.
ALTER TABLE "properties"
    ADD CONSTRAINT "chk_properties_bedrooms_nonnegative" CHECK ("bedrooms" >= 0),
    ADD CONSTRAINT "chk_properties_bathrooms_nonnegative" CHECK ("bathrooms" >= 0),
    ADD CONSTRAINT "chk_properties_floor_label_not_blank" CHECK (
        "floor_label" IS NULL OR "floor_label" ~ '[^[:space:]]'
    );

-- Core facts must not also be configurable Attributes. Validate existing keys as
-- well: a collision aborts this whole migration for explicit reconciliation;
-- never delete, rename or reinterpret an existing Definition automatically.
ALTER TABLE "attribute_definitions"
    ADD CONSTRAINT "chk_attribute_definitions_property_room_keys" CHECK (
        lower(replace("key", '-', '')) NOT IN (
            'bedrooms', 'bedroom', 'bathrooms', 'bathroom', 'floorlabel', 'floor'
        )
    );

COMMIT;
