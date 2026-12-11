import { z } from "zod";
import { PROPERTY_SCHEMA_MAX_PAGE } from "../property-schema.constants.js";

export const schemaKeySchema = z
  .string()
  .max(64)
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
export const schemaLabelSchema = z.string().trim().min(1).max(160);
export const schemaPageSchema = z.int().min(1).max(PROPERTY_SCHEMA_MAX_PAGE).default(1);
export const schemaPageSizeSchema = z.int().min(1).max(100).default(20);
const positiveParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .optional();
export const schemaQuerySchema = z.strictObject({
  page: positiveParam.pipe(schemaPageSchema),
  pageSize: positiveParam.pipe(schemaPageSizeSchema),
});
