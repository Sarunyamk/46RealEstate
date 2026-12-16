import { z } from "zod";
import type { ReadPropertyAttributesResponse } from "@46/api-client";
import { propertyAttributeDisplayVersionSchema } from "./property-attribute-view.schema";
import { propertyEditorSchema } from "../forms/property-editor.schema";
import { backOfficePageSizes } from "@/features/identity/back-office-table.constants";

// Allowlisted UI hints, not a copy of the Nest rule engine. Number range checks stay in Nest.
const rules = z.object({
  minLength: z.int().nonnegative().optional(),
  maxLength: z.int().positive().optional(),
  min: z.string().optional(),
  max: z.string().optional(),
  integer: z.boolean().optional(),
  minSelected: z.int().nonnegative().optional(),
  maxSelected: z.int().positive().optional(),
});
export const propertyAttributeEditorVersionSchema = propertyAttributeDisplayVersionSchema.extend({
  versionId: z.uuid(),
  multiline: z.boolean(),
  validation: rules,
});
export const propertyAttributeEditorItemSchema = z.object({
  definitionId: z.uuid(),
  deprecated: z.boolean(),
  definitionVersion: propertyAttributeEditorVersionSchema,
  newerVersion: propertyAttributeEditorVersionSchema.nullable(),
  currentValue: z
    .object({
      value: z.union([z.string(), z.boolean(), z.array(z.string())]),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
      createdByName: z.string(),
    })
    .nullable(),
});
export const propertyAttributeEditorPageSchema = z.object({
  propertyCode: z.string(),
  propertyVersion: propertyEditorSchema.shape.version,
  items: z.array(propertyAttributeEditorItemSchema).max(100),
  page: z.int().positive(),
  pageSize: z.literal(backOfficePageSizes),
  totalItems: z.int().nonnegative(),
  totalPages: z.int().nonnegative(),
});
export function projectPropertyAttributeEditor(data: ReadPropertyAttributesResponse) {
  return propertyAttributeEditorPageSchema.safeParse(data);
}
export type PropertyAttributeEditorItem = z.output<typeof propertyAttributeEditorItemSchema>;
export type PropertyAttributeEditorVersion = z.output<typeof propertyAttributeEditorVersionSchema>;
export type PropertyAttributeEditorPage = z.output<typeof propertyAttributeEditorPageSchema>;
