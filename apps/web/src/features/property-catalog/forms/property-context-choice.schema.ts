import { z } from "zod";
import type { PropertyBuildingChoicesResponse } from "@46/api-client";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import {
  catalogProjectChoicePageSchema,
  toCatalogProjectReferencePage,
  catalogProjectReferenceLabel,
} from "./catalog-project-choice.schema";
import type { CatalogReferencePage } from "./catalog-reference.schema";
type BuildingPage = Pick<PropertyBuildingChoicesResponse, "page" | "totalPages" | "items">;
export const propertyBuildingChoicePageSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      buildingCode: z.string(),
      nameTh: z.string(),
      nameEn: z.string(),
      project: catalogProjectChoicePageSchema.shape.items.element.nullable(),
    }),
  ),
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
}) satisfies z.ZodType<BuildingPage>;
export function toPropertyBuildingReferencePage(data: BuildingPage): CatalogReferencePage {
  return {
    page: data.page,
    totalPages: data.totalPages,
    items: data.items.map((item) => ({
      id: item.id,
      label: propertyBuildingReferenceLabel(item),
    })),
  };
}
export function propertyBuildingReferenceLabel(item: BuildingPage["items"][number]) {
  return `${item.nameTh} · ${item.buildingCode} — ${item.project ? `${labels.project} ${catalogProjectReferenceLabel(item.project)}` : labels.standaloneBuilding}`;
}
export function projectPropertyProjectChoices(data: unknown): CatalogReferencePage | null {
  const parsed = catalogProjectChoicePageSchema.safeParse(data);
  return parsed.success ? toCatalogProjectReferencePage(parsed.data) : null;
}
export function projectPropertyBuildingChoices(data: unknown): CatalogReferencePage | null {
  const parsed = propertyBuildingChoicePageSchema.safeParse(data);
  return parsed.success ? toPropertyBuildingReferencePage(parsed.data) : null;
}
