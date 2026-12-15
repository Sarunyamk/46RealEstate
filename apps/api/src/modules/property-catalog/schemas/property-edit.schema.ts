import { z } from "zod";
import { propertyInputSchema, propertyRecordSchema } from "./property-catalog.schema.js";
import { PROPERTY_VERSION_MAX } from "../property-catalog.constants.js";
export const propertyVersionSchema = z.int().min(1).max(PROPERTY_VERSION_MAX);
export const propertyIdSchema = z.uuid().transform((id) => id.toLowerCase());
export const propertyParamsSchema = z.strictObject({ propertyId: propertyIdSchema });
// Reuse intake bounds and its exclusive-context refinement; full replacement requires explicit nulls.
export const propertySnapshotSchema = propertyInputSchema.safeExtend({
  areaSqm: propertyInputSchema.shape.areaSqm.unwrap(),
  legacyReference: propertyInputSchema.shape.legacyReference.unwrap(),
  directProjectId: propertyInputSchema.shape.directProjectId.unwrap(),
  buildingId: propertyInputSchema.shape.buildingId.unwrap(),
});
export type PropertySnapshot = z.output<typeof propertySnapshotSchema>;
export const propertyUpdateSchema = z.strictObject({
  expectedVersion: propertyVersionSchema,
  snapshot: propertySnapshotSchema,
});
export type PropertyUpdate = z.output<typeof propertyUpdateSchema>;
export const propertyDetailSchema = propertyRecordSchema.extend({
  version: propertyVersionSchema,
  directProjectId: z.uuid().nullable(),
  buildingId: z.uuid().nullable(),
});
