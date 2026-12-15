import { z } from "zod";
import type { PropertyProjectChoicesResponse } from "@46/api-client";
import type { CatalogReferencePage } from "./catalog-reference.schema";
type ProjectPage = Pick<PropertyProjectChoicesResponse, "page" | "totalPages" | "items">;
export const catalogProjectChoicePageSchema = z.object({
  items: z.array(
    z.object({ id: z.uuid(), projectCode: z.string(), nameTh: z.string(), nameEn: z.string() }),
  ),
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
}) satisfies z.ZodType<ProjectPage>;
export function toCatalogProjectReferencePage(data: ProjectPage): CatalogReferencePage {
  return {
    page: data.page,
    totalPages: data.totalPages,
    items: data.items.map((item) => ({
      id: item.id,
      label: catalogProjectReferenceLabel(item),
    })),
  };
}
export function catalogProjectReferenceLabel(project: ProjectPage["items"][number]) {
  return `${project.nameTh} · ${project.projectCode}`;
}
