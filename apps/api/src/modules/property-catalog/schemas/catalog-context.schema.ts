import { z } from "zod";

export const projectChoiceSchema = z.object({
  id: z.uuid(),
  projectCode: z.string(),
  nameTh: z.string(),
  nameEn: z.string(),
});
export const projectReferenceSchema = projectChoiceSchema.extend({ archived: z.boolean() });
export const buildingChoiceShape = {
  id: z.uuid(),
  buildingCode: z.string(),
  nameTh: z.string(),
  nameEn: z.string(),
};
export const buildingReferenceSchema = z.object({
  ...buildingChoiceShape,
  archived: z.boolean(),
});
const contextName = z.string().trim().min(1).max(160);
export const catalogContextNamesShape = { nameTh: contextName, nameEn: contextName };
export const catalogAttributionShape = {
  id: z.uuid(),
  createdById: z.uuid(),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};
