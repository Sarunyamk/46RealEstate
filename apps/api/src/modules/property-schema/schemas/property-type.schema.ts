import { z } from "zod";
import { PROPERTY_TYPE_GROUPS, PROPERTY_TYPE_MAX_PAGE } from "../property-schema.constants.js";

export const propertyTypeInputSchema = z.strictObject({
  key: z
    .string()
    .max(64)
    .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/),
  group: z.enum(PROPERTY_TYPE_GROUPS),
  nameTh: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().min(1).max(160),
});
export const propertyTypeCreatedSchema = z.object({ id: z.uuid() });
export const propertyTypeUpdateSchema = propertyTypeInputSchema
  .omit({ key: true })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, { message: "Provide at least one change" });
export const propertyTypePageSchema = z
  .number()
  .int()
  .min(1)
  .max(PROPERTY_TYPE_MAX_PAGE)
  .default(1);
export const propertyTypePageSizeSchema = z.number().int().min(1).max(100).default(20);
const positiveNumberParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .optional();
export const propertyTypeQuerySchema = z.strictObject({
  page: positiveNumberParam.pipe(propertyTypePageSchema),
  pageSize: positiveNumberParam.pipe(propertyTypePageSizeSchema),
});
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
  totalPages: z.number().int().min(0).max(PROPERTY_TYPE_MAX_PAGE),
});
