import { z } from "zod";
import type { ReadPropertyResponse } from "@46/api-client";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import {
  catalogProjectChoicePageSchema,
  catalogProjectReferenceLabel,
} from "./catalog-project-choice.schema";
import {
  propertyBuildingChoicePageSchema,
  propertyBuildingReferenceLabel,
} from "./property-context-choice.schema";
import type { PropertyFormValues } from "./property-form.schema";
import { propertyRoomViewSchema } from "./property-room.schema";
type EditorView = Omit<ReadPropertyResponse, "id" | "createdById">;
export const propertyEditorIdSchema = z.uuid();
// Private view strips upstream identity/creator IDs and future transport metadata.
export const propertyEditorSchema = z.object({
  ...propertyRoomViewSchema.shape,
  propertyCode: z.string(),
  internalName: z.string(),
  areaSqm: z.string().nullable(),
  legacyReference: z.string().nullable(),
  propertyType: propertyTypeChoicePageSchema.shape.items.element.extend({ archived: z.boolean() }),
  project: catalogProjectChoicePageSchema.shape.items.element
    .extend({ archived: z.boolean() })
    .nullable(),
  building: propertyBuildingChoicePageSchema.shape.items.element
    .omit({ project: true })
    .extend({ archived: z.boolean() })
    .nullable(),
  directProjectId: z.uuid().nullable(),
  buildingId: z.uuid().nullable(),
  version: z.int().min(1).max(2147483647),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}) satisfies z.ZodType<EditorView>;
export type PropertyEditorData = z.output<typeof propertyEditorSchema>;
export function propertyFormValues(record: PropertyEditorData): PropertyFormValues {
  return {
    internalName: record.internalName,
    propertyTypeId: record.propertyType.id,
    areaSqm: record.areaSqm ?? "",
    legacyReference: record.legacyReference ?? "",
    bedrooms: record.bedrooms?.toString() ?? "",
    bathrooms: record.bathrooms?.toString() ?? "",
    floorLabel: record.floorLabel ?? "",
    contextMode: record.buildingId ? "building" : record.directProjectId ? "project" : "standalone",
    directProjectId: record.directProjectId ?? "",
    buildingId: record.buildingId ?? "",
  };
}
export function propertyReferenceSelections(record: PropertyEditorData) {
  return {
    type: {
      id: record.propertyType.id,
      label:
        record.propertyType.nameTh +
        (record.propertyType.archived ? ` · ${labels.archivedType}` : ""),
    },
    project: record.project
      ? {
          id: record.project.id,
          label:
            catalogProjectReferenceLabel(record.project) +
            (record.project.archived ? ` · ${labels.archivedType}` : ""),
        }
      : null,
    building: record.building
      ? {
          id: record.building.id,
          label:
            propertyBuildingReferenceLabel({ ...record.building, project: record.project }) +
            (record.building.archived || record.project?.archived
              ? ` · ${labels.archivedType}`
              : ""),
        }
      : null,
  };
}
