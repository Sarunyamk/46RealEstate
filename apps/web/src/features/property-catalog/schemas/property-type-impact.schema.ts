import { z } from "zod";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { backOfficePageSizes } from "@/features/identity/back-office-table.constants";
import { propertyEditorSchema } from "../forms/property-editor.schema";

export const propertyTypeImpactQuerySchema = z.strictObject(backOfficePageQuery);
// Private display projection, not a replacement for the generated request or Nest policy.
export const propertyTypeImpactSchema = z
  .object({
    propertyCode: z.string(),
    propertyVersion: propertyEditorSchema.shape.version,
    targetPropertyType: z.object({ id: z.uuid(), nameTh: z.string(), archived: z.boolean() }),
    requiresConfirmation: z.boolean(),
    confirmationKey: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .nullable(),
    items: z.array(z.object({ labelTh: z.string(), version: z.int().positive() })).max(100),
    page: z.int().positive(),
    pageSize: z.literal(backOfficePageSizes),
    totalItems: z.int().nonnegative(),
    totalPages: z.int().nonnegative(),
  })
  .refine(
    (data) =>
      data.requiresConfirmation === data.totalItems > 0 &&
      data.requiresConfirmation === (data.confirmationKey !== null) &&
      data.items.length <= data.pageSize,
  );
export type PropertyTypeImpact = z.output<typeof propertyTypeImpactSchema>;
