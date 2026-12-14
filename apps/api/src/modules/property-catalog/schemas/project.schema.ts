import { z } from "zod";
import { catalogPageEnvelopeSchema } from "./property-catalog.schema.js";

const projectName = z.string().trim().min(1).max(160);
export const projectInputSchema = z.strictObject({ nameTh: projectName, nameEn: projectName });
export type ProjectInput = z.output<typeof projectInputSchema>;
export const projectRecordSchema = z.object({
  id: z.uuid(),
  projectCode: z.string(),
  nameTh: z.string(),
  nameEn: z.string(),
  createdById: z.uuid(),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const projectListSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(projectRecordSchema),
});
