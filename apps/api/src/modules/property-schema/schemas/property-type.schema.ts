import { z } from "zod";
import { PROPERTY_TYPE_GROUPS, PROPERTY_SCHEMA_MAX_PAGE } from "../property-schema.constants.js";
import {
  schemaKeySchema,
  schemaLabelSchema,
  schemaPageSchema,
  schemaPageSizeSchema,
  schemaQuerySchema,
} from "./property-schema-fields.schema.js";

export const propertyTypeInputSchema = z.strictObject({
  key: schemaKeySchema,
  group: z.enum(PROPERTY_TYPE_GROUPS),
  nameTh: schemaLabelSchema,
  nameEn: schemaLabelSchema,
});
export const propertyTypeCreatedSchema = z.object({ id: z.uuid() });
export const propertyTypeUpdateSchema = propertyTypeInputSchema
  .omit({ key: true })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, { message: "Provide at least one change" });
export const propertyTypePageSchema = schemaPageSchema;
export const propertyTypePageSizeSchema = schemaPageSizeSchema;
export const propertyTypeQuerySchema = schemaQuerySchema;
export const propertyTypeListSchema = z.object({
  items: z.array(
    propertyTypeInputSchema.extend({
      id: z.uuid(),
      createdById: z.uuid(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    }),
  ),
  page: propertyTypePageSchema,
  pageSize: propertyTypePageSizeSchema,
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().min(0).max(PROPERTY_SCHEMA_MAX_PAGE),
});
