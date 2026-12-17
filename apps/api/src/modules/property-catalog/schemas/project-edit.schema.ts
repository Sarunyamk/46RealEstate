import { z } from "zod";
import { projectInputSchema, projectRecordSchema } from "./project.schema.js";
import { catalogVersionSchema } from "./catalog-version.schema.js";

export const projectIdSchema = z.uuid().transform((id) => id.toLowerCase());
export const projectParamsSchema = z.strictObject({ projectId: projectIdSchema });
export type ProjectParams = z.output<typeof projectParamsSchema>;
export const projectUpdateSchema = z.strictObject({
  expectedVersion: catalogVersionSchema,
  snapshot: projectInputSchema,
});
export const projectDetailSchema = projectRecordSchema.extend({
  version: catalogVersionSchema,
  archivedAt: z.iso.datetime().nullable(),
});
export type ProjectUpdate = z.output<typeof projectUpdateSchema>;
