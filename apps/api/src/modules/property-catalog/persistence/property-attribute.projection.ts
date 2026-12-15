import { Prisma } from "#api/generated/prisma/client";
import type { PropertyAttributeItem } from "../schemas/property-attributes.schema.js";

// One definition per page row. Latest applicability applies only to empty fields;
// an existing current value always retains its own saved definition version.
export function eligiblePropertyAttributes(propertyId: string, propertyTypeId: string) {
  return Prisma.sql`WITH latest AS (
    SELECT DISTINCT ON (definition_id) id, definition_id FROM attribute_definition_versions
    ORDER BY definition_id, version DESC
  ), eligible AS (
    SELECT d.id, d.key, COALESCE(v.definition_version_id, l.id) AS version_id
    FROM attribute_definitions d JOIN latest l ON l.definition_id=d.id
    LEFT JOIN property_attribute_values v ON v.definition_id=d.id
      AND v.property_id=${propertyId}::uuid AND v.retired_at IS NULL
    WHERE v.id IS NOT NULL OR (d.deprecated_at IS NULL AND EXISTS (
      SELECT 1 FROM attribute_type_assignments a
      WHERE a.version_id=l.id AND a.property_type_id=${propertyTypeId}::uuid
    ))
  )`;
}
const versionSelect = {
  id: true,
  version: true,
  dataType: true,
  multiline: true,
  labelTh: true,
  labelEn: true,
  helpTh: true,
  helpEn: true,
  unitTh: true,
  unitEn: true,
  isRequired: true,
  sortOrder: true,
  validation: true,
  options: {
    select: { key: true, labelTh: true, labelEn: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { key: "asc" }],
  },
  propertyTypes: { select: { propertyTypeId: true } },
} satisfies Prisma.AttributeDefinitionVersionSelect;
export const attributeReadSelect = {
  id: true,
  key: true,
  deprecatedAt: true,
  versions: { select: versionSelect, orderBy: { version: "desc" }, take: 1 },
} satisfies Prisma.AttributeDefinitionSelect;
export const attributeSavedValueSelect = {
  id: true,
  definitionId: true,
  value: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { displayName: true } },
  definitionVersion: { select: versionSelect },
} satisfies Prisma.PropertyAttributeValueSelect;
type Version = Prisma.AttributeDefinitionVersionGetPayload<{ select: typeof versionSelect }>;
type Definition = Prisma.AttributeDefinitionGetPayload<{ select: typeof attributeReadSelect }>;
type SavedValue = Prisma.PropertyAttributeValueGetPayload<{
  select: typeof attributeSavedValueSelect;
}>;
function versionView({
  id,
  propertyTypes: _assignments,
  helpTh,
  helpEn,
  unitTh,
  unitEn,
  validation,
  ...rest
}: Version) {
  return {
    ...rest,
    versionId: id,
    validation: validation as Record<string, unknown>,
    ...(helpTh === null ? {} : { helpTh }),
    ...(helpEn === null ? {} : { helpEn }),
    ...(unitTh === null ? {} : { unitTh }),
    ...(unitEn === null ? {} : { unitEn }),
  };
}
export function toPropertyAttributeItem(
  definition: Definition,
  saved: SavedValue | undefined,
  typeId: string,
): PropertyAttributeItem {
  const latest = definition.versions[0]!;
  const selected = saved?.definitionVersion ?? latest;
  const newer =
    !definition.deprecatedAt &&
    latest.id !== selected.id &&
    latest.propertyTypes.some((type) => type.propertyTypeId === typeId);
  return {
    definitionId: definition.id,
    key: definition.key,
    deprecated: definition.deprecatedAt !== null,
    definitionVersion: versionView(selected),
    newerVersion: newer ? versionView(latest) : null,
    currentValue: saved
      ? {
          id: saved.id,
          value: saved.value as NonNullable<PropertyAttributeItem["currentValue"]>["value"],
          createdAt: saved.createdAt.toISOString(),
          updatedAt: saved.updatedAt.toISOString(),
          createdByName: saved.createdBy.displayName,
        }
      : null,
  };
}
