import { z } from "zod";
import type { CreatePropertyData } from "@46/api-client";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
export const propertyFormSchema = z.object({
  internalName: z.string().trim().min(1, labels.required).max(160, labels.tooLong),
  propertyTypeId: z.string().pipe(z.uuid({ error: labels.typeRequired })),
  legacyReference: z.string().trim().max(160, labels.tooLong),
  areaSqm: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || (/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(value) && /[1-9]/.test(value)),
      labels.areaInvalid,
    ),
});
export type PropertyFormValues = z.output<typeof propertyFormSchema>;
export function propertyCreateRequest(values: PropertyFormValues): CreatePropertyData["body"] {
  return {
    ...values,
    areaSqm: values.areaSqm || null,
    legacyReference: values.legacyReference || null,
  };
}
