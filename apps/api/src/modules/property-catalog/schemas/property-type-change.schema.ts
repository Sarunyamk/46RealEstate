import { z } from "zod";
import { attributeDefinitionRecordSchema } from "#api/modules/property-schema/schemas/attribute-definition.schema";
import { propertyIdSchema, propertyVersionSchema } from "./property-edit.schema.js";
import { propertyAttributesSchema } from "./property-attributes.schema.js";
import { propertyTypeChangeConfirmationKeySchema } from "./property-type-change-fields.schema.js";

export const propertyTypeChangePreviewInputSchema = z.strictObject({
  expectedPropertyVersion: propertyVersionSchema,
  targetPropertyTypeId: propertyIdSchema,
});
export const propertyTypeChangeImpactItemSchema = attributeDefinitionRecordSchema
  .pick({ key: true, labelTh: true, labelEn: true, version: true })
  .extend({ valueId: z.uuid(), definitionId: z.uuid(), definitionVersionId: z.uuid() });
export const propertyTypeChangePreviewSchema = propertyAttributesSchema
  .omit({ items: true })
  .extend({
    targetPropertyType: z.object({
      id: z.uuid(),
      nameTh: z.string(),
      nameEn: z.string(),
      archived: z.boolean(),
    }),
    requiresConfirmation: z.boolean(),
    confirmationKey: propertyTypeChangeConfirmationKeySchema.nullable(),
    items: z.array(propertyTypeChangeImpactItemSchema),
  });
export type PropertyTypeChangePreviewInput = z.output<typeof propertyTypeChangePreviewInputSchema>;
export type PropertyTypeChangeImpactItem = z.output<typeof propertyTypeChangeImpactItemSchema>;
export type PropertyTypeChangePreview = z.output<typeof propertyTypeChangePreviewSchema>;
