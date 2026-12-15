import { z } from "zod";
// Private, display-only picker view. Nest HTTP types remain generated.
export const catalogReferencePageSchema = z.object({
  items: z.array(z.object({ id: z.uuid(), label: z.string() })),
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
});
export type CatalogReferencePage = z.infer<typeof catalogReferencePageSchema>;
export type CatalogReferenceSelection = CatalogReferencePage["items"][number];
export const CATALOG_REFERENCE_PAGE_SIZE = 25;
