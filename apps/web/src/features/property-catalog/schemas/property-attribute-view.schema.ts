import { z } from "zod";
import type { ReadPropertyAttributesResponse } from "@46/api-client";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { propertyEditorSchema } from "../forms/property-editor.schema";

export const propertyAttributeQuerySchema = z.strictObject({
  ...backOfficePageQuery,
  edit: z.literal("1").optional(),
  updated: z.literal("1").optional(),
});
// Display projection only. Nest remains the owner of value rules and applicability.
export const propertyAttributeDisplayVersionSchema = z.object({
  version: z.int().positive(),
  dataType: z.enum(["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"]),
  labelTh: z.string(),
  helpTh: z.string().optional(),
  unitTh: z.string().optional(),
  isRequired: z.boolean(),
  options: z.array(z.object({ key: z.string(), labelTh: z.string() })),
});
const itemSchema = z.object({
  definitionId: z.uuid(),
  deprecated: z.boolean(),
  definitionVersion: propertyAttributeDisplayVersionSchema,
  newerVersion: z.object({ version: z.int().positive() }).nullable(),
  currentValue: z
    .object({
      value: z.union([z.string(), z.boolean(), z.array(z.string())]),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
      createdByName: z.string(),
    })
    .nullable(),
});
const viewSchema = z.object({
  propertyCode: z.string(),
  propertyVersion: propertyEditorSchema.shape.version,
  items: z.array(itemSchema),
  page: z.int().positive(),
  pageSize: z.literal([10, 25, 50, 100]),
  totalItems: z.int().nonnegative(),
  totalPages: z.int().nonnegative(),
});
export function projectPropertyAttributeView(data: ReadPropertyAttributesResponse) {
  return viewSchema.safeParse(data);
}
export type PropertyAttributeViewItem = z.output<typeof itemSchema>;
