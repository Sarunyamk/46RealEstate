import { Prisma } from "#api/generated/prisma/client";
import type { PropertyTypeChangeImpactItem } from "../schemas/property-type-change.schema.js";

// Saved-version applicability, including deprecated definitions; never latest-version rules.
export function affectedPropertyTypeValues(
  propertyId: string,
  currentTypeId: string,
  targetTypeId: string,
) {
  return Prisma.sql`WITH affected AS (
    SELECT v.id, v.definition_id, v.definition_version_id
    FROM property_attribute_values v
    WHERE v.property_id=${propertyId}::uuid AND v.retired_at IS NULL
      AND ${currentTypeId}::uuid <> ${targetTypeId}::uuid
      AND NOT EXISTS (SELECT 1 FROM attribute_type_assignments a
        WHERE a.version_id=v.definition_version_id AND a.property_type_id=${targetTypeId}::uuid)
  )`;
}
export const typeChangeTargetSelect = {
  id: true,
  key: true,
  group: true,
  nameTh: true,
  nameEn: true,
  updatedAt: true,
  archivedAt: true,
} satisfies Prisma.PropertyTypeSelect;
type Target = Prisma.PropertyTypeGetPayload<{ select: typeof typeChangeTargetSelect }>;

export async function readPropertyTypeChangeImpactSnapshot(
  tx: Prisma.TransactionClient,
  property: { id: string; version: number; propertyTypeId: string },
  target: Target,
) {
  const affected = affectedPropertyTypeValues(property.id, property.propertyTypeId, target.id);
  // The digest covers every affected immutable record, independently of pagination.
  // This is a freshness fingerprint, never an authorization token or proof of a prior request.
  const context = JSON.stringify([
    "property-type-change-v1",
    property.id,
    property.version,
    target.id,
    target.key,
    target.group,
    target.nameTh,
    target.nameEn,
    target.updatedAt.toISOString(),
  ]);
  const [summary] = await tx.$queryRaw<
    { totalItems: number; valueIds: string[]; confirmationKey: string }[]
  >(Prisma.sql`
    ${affected} SELECT count(*)::int AS "totalItems",
      COALESCE(array_agg(id::text ORDER BY id), ARRAY[]::text[]) AS "valueIds",
      encode(sha256(convert_to(jsonb_build_array(${context}::jsonb,
        COALESCE(array_agg(id::text ORDER BY id), ARRAY[]::text[]))::text,'UTF8')),'hex') AS "confirmationKey"
    FROM affected`);
  return {
    valueIds: summary!.valueIds,
    totalItems: summary!.totalItems,
    confirmationKey: summary!.totalItems > 0 ? summary!.confirmationKey : null,
  };
}

export async function readPropertyTypeChangeImpact(
  tx: Prisma.TransactionClient,
  property: { id: string; version: number; propertyTypeId: string },
  target: Target,
  page: { page: number; pageSize: number },
) {
  const summary = await readPropertyTypeChangeImpactSnapshot(tx, property, target);
  const affected = affectedPropertyTypeValues(property.id, property.propertyTypeId, target.id);
  const records = await tx.$queryRaw<PropertyTypeChangeImpactItem[]>(Prisma.sql`
    ${affected} SELECT a.id AS "valueId", a.definition_id AS "definitionId",
      a.definition_version_id AS "definitionVersionId", d.key,
      v.label_th AS "labelTh", v.label_en AS "labelEn", v.version
    FROM affected a JOIN attribute_definitions d ON d.id=a.definition_id
    JOIN attribute_definition_versions v ON v.id=a.definition_version_id
    ORDER BY v.sort_order,d.key,a.id
    LIMIT ${page.pageSize} OFFSET ${(page.page - 1) * page.pageSize}`);
  return {
    records,
    totalItems: summary.totalItems,
    confirmationKey: summary.confirmationKey,
  };
}
