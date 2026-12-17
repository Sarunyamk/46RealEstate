import type { Prisma } from "#api/generated/prisma/client";
import type {
  ProjectRecord,
  ProjectDetailRecord,
} from "../interfaces/property-catalog-repository.interface.js";

export const projectSelect = {
  id: true,
  projectCode: true,
  nameTh: true,
  nameEn: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProjectSelect;
export const projectDetailSelect = {
  ...projectSelect,
  version: true,
  archivedAt: true,
} satisfies Prisma.ProjectSelect;
export function toProjectDetailRecord(
  row: Prisma.ProjectGetPayload<{ select: typeof projectDetailSelect }>,
  createdByName: string,
): ProjectDetailRecord {
  return { ...row, createdByName };
}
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
export function toProjectReference(
  project: Prisma.ProjectGetPayload<{ select: typeof projectReferenceSelect }> | null,
) {
  return project
    ? {
        id: project.id,
        projectCode: project.projectCode,
        nameTh: project.nameTh,
        nameEn: project.nameEn,
        archived: project.archivedAt !== null,
      }
    : null;
}
export function toProjectRecord(
  row: Prisma.ProjectGetPayload<{ select: typeof projectSelect }>,
  createdByName: string,
): ProjectRecord {
  return { ...row, createdByName };
}
