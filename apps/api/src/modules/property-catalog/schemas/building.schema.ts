import { z } from "zod";
import {
  catalogContextNamesShape,
  catalogAttributionShape,
  projectChoiceSchema,
  projectReferenceSchema,
} from "./catalog-context.schema.js";
export { projectChoiceSchema } from "./catalog-context.schema.js";
import { catalogPageEnvelopeSchema } from "./property-catalog.schema.js";
export const buildingInputSchema = z.strictObject({
  ...catalogContextNamesShape,
  projectId: z
    .uuid()
    .transform((id) => id.toLowerCase())
    .nullable()
    .optional(),
});
export type BuildingInput = z.output<typeof buildingInputSchema>;
export const buildingRecordSchema = z.object({
  ...catalogAttributionShape,
  buildingCode: z.string(),
  nameTh: z.string(),
  nameEn: z.string(),
  project: projectReferenceSchema.nullable(),
});
export const buildingListSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(buildingRecordSchema),
});
export const projectChoicesSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(projectChoiceSchema),
});
