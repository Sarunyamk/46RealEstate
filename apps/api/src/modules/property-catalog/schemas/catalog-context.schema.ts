import { z } from "zod";
const contextName = z.string().trim().min(1).max(160);
export const catalogContextNamesShape = { nameTh: contextName, nameEn: contextName };
export const catalogAttributionShape = {
  id: z.uuid(),
  createdById: z.uuid(),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};
