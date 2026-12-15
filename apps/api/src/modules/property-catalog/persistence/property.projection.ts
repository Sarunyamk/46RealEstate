import type { Prisma } from "#api/generated/prisma/client";
import type {
  PropertyRecord,
  PropertyDetailRecord,
} from "../interfaces/property-catalog-repository.interface.js";
import type { PropertySnapshot } from "../schemas/property-edit.schema.js";
import { projectReferenceSelect, toProjectReference } from "./project.projection.js";

export const buildingContextSelect = {
  id: true,
  buildingCode: true,
  nameTh: true,
  nameEn: true,
  archivedAt: true,
  projectId: true,
  project: { select: projectReferenceSelect },
} satisfies Prisma.BuildingSelect;
export const propertyContextSelect = {
  directProject: { select: projectReferenceSelect },
  building: { select: buildingContextSelect },
} satisfies Prisma.PropertySelect;

export const propertySelect = {
  id: true,
  propertyCode: true,
  internalName: true,
  propertyTypeId: true,
  legacyReference: true,
  areaSqm: true,
  bedrooms: true,
  bathrooms: true,
  floorLabel: true,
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
type ContextRow = Prisma.PropertyGetPayload<{ select: typeof propertyContextSelect }>;
export const propertyDetailSelect = {
  ...propertySelect,
  ...propertyContextSelect,
  version: true,
  directProjectId: true,
  buildingId: true,
  archivedAt: true,
  propertyType: { select: catalogTypeSelect },
  createdBy: { select: { displayName: true } },
} satisfies Prisma.PropertySelect;
type DetailRow = Prisma.PropertyGetPayload<{ select: typeof propertyDetailSelect }>;
export function toPropertySnapshot(row: DetailRow): PropertySnapshot {
  return {
    internalName: row.internalName,
    propertyTypeId: row.propertyTypeId,
    areaSqm: row.areaSqm?.toFixed(6) ?? null,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    floorLabel: row.floorLabel,
    legacyReference: row.legacyReference,
    directProjectId: row.directProjectId,
    buildingId: row.buildingId,
  };
}
export function toPropertyDetailRecord(row: DetailRow): PropertyDetailRecord {
  return {
    ...toPropertyRecord(row, row.propertyType, row.createdBy.displayName, row),
    version: row.version,
    directProjectId: row.directProjectId,
    buildingId: row.buildingId,
  };
}

export function toPropertyRecord(
  row: PropertyRow,
  type: TypeRow,
  createdByName: string,
  context: ContextRow,
): PropertyRecord {
  const project = context.building ? context.building.project : context.directProject;
  const building = context.building;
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
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    floorLabel: row.floorLabel,
    legacyReference: row.legacyReference,
    project: toProjectReference(project),
    building: building
      ? {
          id: building.id,
          buildingCode: building.buildingCode,
          nameTh: building.nameTh,
          nameEn: building.nameEn,
          archived: building.archivedAt !== null,
        }
      : null,
    createdById: row.createdById,
    createdByName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
