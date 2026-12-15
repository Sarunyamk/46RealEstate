import { z } from "zod";
import type { UpdatePropertyData } from "@46/api-client";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { propertyRoomFormSchema } from "./property-room.schema";
export const propertyFormSchema = z
  .object({
    ...propertyRoomFormSchema.shape,
    internalName: z.string().trim().min(1, labels.required).max(160, labels.tooLong),
    propertyTypeId: z.string().pipe(z.uuid({ error: labels.typeRequired })),
    legacyReference: z.string().trim().max(160, labels.tooLong),
    areaSqm: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          (/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(value) && /[1-9]/.test(value)),
        labels.areaInvalid,
      ),
    contextMode: z.enum(["standalone", "project", "building"]),
    directProjectId: z.string(),
    buildingId: z.string(),
  })
  .superRefine((values, context) => {
    if (values.contextMode === "project" && !z.uuid().safeParse(values.directProjectId).success)
      context.addIssue({
        code: "custom",
        path: ["directProjectId"],
        message: labels.projectRequired,
      });
    if (values.contextMode === "building" && !z.uuid().safeParse(values.buildingId).success)
      context.addIssue({ code: "custom", path: ["buildingId"], message: labels.buildingRequired });
  });
export type PropertyFormValues = z.output<typeof propertyFormSchema>;
export function propertySnapshotRequest(
  values: PropertyFormValues,
): UpdatePropertyData["body"]["snapshot"] {
  return {
    internalName: values.internalName,
    propertyTypeId: values.propertyTypeId,
    areaSqm: values.areaSqm || null,
    legacyReference: values.legacyReference || null,
    bedrooms: values.bedrooms === "" ? null : Number(values.bedrooms),
    bathrooms: values.bathrooms === "" ? null : Number(values.bathrooms),
    floorLabel: values.floorLabel || null,
    directProjectId: values.contextMode === "project" ? values.directProjectId : null,
    buildingId: values.contextMode === "building" ? values.buildingId : null,
  };
}
