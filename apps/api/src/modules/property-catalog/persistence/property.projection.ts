import type { Prisma } from "#api/generated/prisma/client";
import type { PropertyRecord } from "../interfaces/property-catalog-repository.interface.js";

export const propertySelect = {
  id: true,
  propertyCode: true,
  internalName: true,
  propertyTypeId: true,
  legacyReference: true,
  areaSqm: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PropertySelect;
export const catalogTypeSelect = {
  id: true,
  nameTh: true,
  nameEn: true,
  archivedAt: true,
} satisfies Prisma.PropertyTypeSelect;
type TypeRow = Prisma.PropertyTypeGetPayload<{ select: typeof catalogTypeSelect }>;
type PropertyRow = Prisma.PropertyGetPayload<{ select: typeof propertySelect }>;

export function toPropertyRecord(
  row: PropertyRow,
  type: TypeRow,
  createdByName: string,
): PropertyRecord {
  return {
    id: row.id,
    propertyCode: row.propertyCode,
    internalName: row.internalName,
    propertyType: {
      id: type.id,
      nameTh: type.nameTh,
      nameEn: type.nameEn,
      archived: type.archivedAt !== null,
    },
    areaSqm: row.areaSqm?.toFixed(6) ?? null,
    legacyReference: row.legacyReference,
    createdById: row.createdById,
    createdByName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
