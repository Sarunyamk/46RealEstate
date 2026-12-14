import type { Prisma } from "#api/generated/prisma/client";
import type { ProjectRecord } from "../interfaces/property-catalog-repository.interface.js";

export const projectSelect = {
  id: true,
  projectCode: true,
  nameTh: true,
  nameEn: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProjectSelect;
export const projectChoiceSelect = {
  id: true,
  projectCode: true,
  nameTh: true,
  nameEn: true,
} satisfies Prisma.ProjectSelect;
export const projectReferenceSelect = {
  ...projectChoiceSelect,
  archivedAt: true,
} satisfies Prisma.ProjectSelect;
export function toProjectRecord(
  row: Prisma.ProjectGetPayload<{ select: typeof projectSelect }>,
  createdByName: string,
): ProjectRecord {
  return { ...row, createdByName };
}
