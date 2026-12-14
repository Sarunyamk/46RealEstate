import { z } from "zod";
import { catalogPageEnvelopeSchema } from "./property-catalog.schema.js";
import { catalogContextNamesShape, catalogAttributionShape } from "./catalog-context.schema.js";

export const projectInputSchema = z.strictObject(catalogContextNamesShape);
export type ProjectInput = z.output<typeof projectInputSchema>;
export const projectRecordSchema = z.object({
  ...catalogAttributionShape,
  projectCode: z.string(),
  nameTh: z.string(),
  nameEn: z.string(),
});
export const projectListSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(projectRecordSchema),
});
