import type { Prisma } from "#api/generated/prisma/client";
import type { AttributeDefinitionRecord } from "../schemas/attribute-definition.schema.js";

export const attributeDefinitionSelect = {
  id: true,
  key: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  versions: {
    orderBy: { version: "desc" },
    take: 1,
    select: {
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
      isPublic: true,
      isFilterable: true,
      isSearchable: true,
      isComparable: true,
      sortOrder: true,
      validation: true,
      createdAt: true,
      createdById: true,
      options: {
        select: { key: true, labelTh: true, labelEn: true, sortOrder: true },
        orderBy: [{ sortOrder: "asc" }, { key: "asc" }],
      },
      propertyTypes: {
        select: {
          propertyType: { select: { id: true, nameTh: true, nameEn: true, archivedAt: true } },
        },
        orderBy: { propertyTypeId: "asc" },
      },
    },
  },
} satisfies Prisma.AttributeDefinitionSelect;

export function toAttributeDefinitionRecord(
  definition: Prisma.AttributeDefinitionGetPayload<{ select: typeof attributeDefinitionSelect }>,
): AttributeDefinitionRecord {
  const version = definition.versions[0]!;
  const {
    id: versionId,
    createdAt,
    createdById,
    helpTh,
    helpEn,
    unitTh,
    unitEn,
    propertyTypes,
    validation,
    ...fields
  } = version;
  return {
    ...fields,
    ...(helpTh !== null && { helpTh }),
    ...(helpEn !== null && { helpEn }),
    ...(unitTh !== null && { unitTh }),
    ...(unitEn !== null && { unitEn }),
    validation: validation as Record<string, unknown>,
    propertyTypeIds: propertyTypes.map(({ propertyType }) => propertyType.id),
    propertyTypes: propertyTypes.map(({ propertyType: { archivedAt, ...type } }) => ({
      ...type,
      archived: archivedAt !== null,
    })),
    id: definition.id,
    key: definition.key,
    createdById: definition.createdById,
    createdAt: definition.createdAt.toISOString(),
    updatedAt: definition.updatedAt.toISOString(),
    versionId,
    versionCreatedAt: createdAt.toISOString(),
    versionCreatedById: createdById,
  };
}
