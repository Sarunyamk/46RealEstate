import type { Prisma } from "#api/generated/prisma/client";
import type {
  PropertyAttributeFieldState,
  PropertyAttributeVersionState,
} from "../types/property-attribute-write.types.js";

const versionSelect = {
  id: true,
  dataType: true,
  validation: true,
  options: { select: { key: true } },
  propertyTypes: { select: { propertyTypeId: true } },
} satisfies Prisma.AttributeDefinitionVersionSelect;
export const attributeWriteDefinitionSelect = {
  id: true,
  deprecatedAt: true,
  versions: { select: versionSelect, orderBy: { version: "desc" }, take: 1 },
} satisfies Prisma.AttributeDefinitionSelect;
export const attributeWriteCurrentSelect = {
  id: true,
  definitionId: true,
  value: true,
  definitionVersion: { select: versionSelect },
} satisfies Prisma.PropertyAttributeValueSelect;
type Version = Prisma.AttributeDefinitionVersionGetPayload<{ select: typeof versionSelect }>;
type Definition = Prisma.AttributeDefinitionGetPayload<{
  select: typeof attributeWriteDefinitionSelect;
}>;
type Current = Prisma.PropertyAttributeValueGetPayload<{
  select: typeof attributeWriteCurrentSelect;
}>;
function versionState(version: Version): PropertyAttributeVersionState {
  return {
    versionId: version.id,
    dataType: version.dataType,
    validation: version.validation,
    optionKeys: version.options.map((option) => option.key),
    propertyTypeIds: version.propertyTypes.map((type) => type.propertyTypeId),
  };
}
export function toAttributeWriteState(
  definition: Definition,
  current: Current | undefined,
): PropertyAttributeFieldState {
  return {
    definitionId: definition.id,
    deprecated: definition.deprecatedAt !== null,
    latest: definition.versions[0] ? versionState(definition.versions[0]) : null,
    current: current
      ? { id: current.id, version: versionState(current.definitionVersion), value: current.value }
      : null,
  };
}
