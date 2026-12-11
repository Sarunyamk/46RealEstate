import { z } from "zod";
import type { ListPropertyTypesResponse } from "@46/api-client";

export const PROPERTY_TYPE_PICKER_PAGE_SIZE = 25;
export type PropertyTypeChoicePage = Pick<ListPropertyTypesResponse, "page" | "totalPages"> & {
  items: Pick<ListPropertyTypesResponse["items"][number], "id" | "nameTh" | "nameEn">[];
};

// Private Next picker projection; the Nest HTTP contract remains generated.
export const propertyTypeChoicePageSchema = z.object({
  items: z.array(z.object({ id: z.uuid(), nameTh: z.string(), nameEn: z.string() })),
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
}) satisfies z.ZodType<PropertyTypeChoicePage>;
