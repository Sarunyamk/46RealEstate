import { z } from "zod";
import type { BuildingProjectChoicesResponse } from "@46/api-client";
import type { CatalogReferencePage } from "./catalog-reference.schema";
// Private Next view projection, derived from the generated operation rather than a second HTTP DTO.
type ProjectPage = Pick<BuildingProjectChoicesResponse, "page" | "totalPages" | "items">;
export const buildingProjectChoicePageSchema = z.object({
  items: z.array(
    z.object({ id: z.uuid(), projectCode: z.string(), nameTh: z.string(), nameEn: z.string() }),
  ),
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
}) satisfies z.ZodType<ProjectPage>;
export function toBuildingProjectReferencePage(data: ProjectPage): CatalogReferencePage {
  return {
    page: data.page,
    totalPages: data.totalPages,
    items: data.items.map((item) => ({
      id: item.id,
      label: `${item.nameTh} · ${item.projectCode}`,
    })),
  };
}
