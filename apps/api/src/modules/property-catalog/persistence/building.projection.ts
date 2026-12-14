import type { Prisma } from "#api/generated/prisma/client";
import type { BuildingRecord } from "../interfaces/property-catalog-repository.interface.js";
import { projectReferenceSelect, toProjectReference } from "./project.projection.js";
export const buildingSelect = {
  id: true,
  buildingCode: true,
  nameTh: true,
  nameEn: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BuildingSelect;
type BuildingRow = Prisma.BuildingGetPayload<{ select: typeof buildingSelect }>;
type ProjectReference = Prisma.ProjectGetPayload<{ select: typeof projectReferenceSelect }>;
export function toBuildingRecord(
  row: BuildingRow,
  project: ProjectReference | null,
  createdByName: string,
): BuildingRecord {
  return {
    ...row,
    createdByName,
    project: toProjectReference(project),
  };
}
