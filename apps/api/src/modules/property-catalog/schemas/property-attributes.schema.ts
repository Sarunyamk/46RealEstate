import { z } from "zod";
import { attributeDefinitionRecordSchema } from "#api/modules/property-schema/schemas/attribute-definition.schema";
import { propertyVersionSchema } from "./property-edit.schema.js";
import { catalogPageSchema, catalogPageSizeSchema } from "./property-catalog.schema.js";
import { PROPERTY_CATALOG_MAX_PAGE } from "../property-catalog.constants.js";

// Reuse the owning module's safe metadata contract, not its persistence models.
export const propertyAttributeVersionSchema = attributeDefinitionRecordSchema.pick({
  versionId: true,
  version: true,
  dataType: true,
  multiline: true,
  labelTh: true,
  labelEn: true,
  helpTh: true,
  helpEn: true,
  unitTh: true,
  unitEn: true,
  isRequired: true,
  sortOrder: true,
  validation: true,
  options: true,
});
export const propertyAttributeItemSchema = z.object({
  definitionId: z.uuid(),
  key: attributeDefinitionRecordSchema.shape.key,
  deprecated: z.boolean(),
  definitionVersion: propertyAttributeVersionSchema,
  newerVersion: propertyAttributeVersionSchema.nullable(),
  currentValue: z
    .object({
      id: z.uuid(),
      value: z.union([z.string(), z.boolean(), z.array(z.string())]),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
      createdByName: z.string(),
    })
    .nullable(),
});
export const propertyAttributesSchema = z.object({
  propertyId: z.uuid(),
  propertyCode: z.string(),
  propertyVersion: propertyVersionSchema,
  items: z.array(propertyAttributeItemSchema),
  page: catalogPageSchema,
  pageSize: catalogPageSizeSchema,
  totalItems: z.int().nonnegative(),
  totalPages: z.int().min(0).max(PROPERTY_CATALOG_MAX_PAGE),
});
export type PropertyAttributeItem = z.output<typeof propertyAttributeItemSchema>;
export type PropertyAttributes = z.output<typeof propertyAttributesSchema>;
