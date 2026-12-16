import { z } from "zod";
import { propertyInputSchema, propertyRecordSchema } from "./property-catalog.schema.js";
import { PROPERTY_VERSION_MAX } from "../property-catalog.constants.js";
import type { PropertyRoomFacts } from "./property-room-facts.schema.js";
import { propertyTypeChangeConfirmationKeySchema } from "./property-type-change-fields.schema.js";
export const propertyVersionSchema = z.int().min(1).max(PROPERTY_VERSION_MAX);
export const propertyIdSchema = z.uuid().transform((id) => id.toLowerCase());
export const propertyParamsSchema = z.strictObject({ propertyId: propertyIdSchema });
// Original snapshot fields require explicit nulls. Added room facts may be omitted by older clients.
export const propertySnapshotSchema = propertyInputSchema.safeExtend({
  areaSqm: propertyInputSchema.shape.areaSqm.unwrap(),
  legacyReference: propertyInputSchema.shape.legacyReference.unwrap(),
  directProjectId: propertyInputSchema.shape.directProjectId.unwrap(),
  buildingId: propertyInputSchema.shape.buildingId.unwrap(),
});
// Application-normalized snapshot: omitted room facts are resolved from the locked current record.
export type PropertySnapshot = z.output<typeof propertySnapshotSchema> & PropertyRoomFacts;
export const propertyUpdateSchema = z.strictObject({
  expectedVersion: propertyVersionSchema,
  snapshot: propertySnapshotSchema,
  attributeRetirementConfirmation: propertyTypeChangeConfirmationKeySchema.optional(),
});
export type PropertyUpdate = z.output<typeof propertyUpdateSchema>;
export const propertyDetailSchema = propertyRecordSchema.extend({
  version: propertyVersionSchema,
  directProjectId: z.uuid().nullable(),
  buildingId: z.uuid().nullable(),
});
