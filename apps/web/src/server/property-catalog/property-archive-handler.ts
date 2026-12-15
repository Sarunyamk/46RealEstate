import "server-only";
import type { NextRequest } from "next/server";
import type { ArchivePropertyData } from "@46/api-client";
import { archiveCatalogProperty } from "@/server/api/properties";
import { propertyEditorIdSchema } from "@/features/property-catalog/forms/property-editor.schema";
import { catalogMutation } from "./catalog-mutation";
import { PROPERTY_ARCHIVE_STATUSES } from "./property-archive-http.constants";

export async function postPropertyArchive(
  request: NextRequest,
  context: { params: Promise<{ propertyId: string }> },
) {
  return catalogMutation(
    request,
    async (body, token) => {
      const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
      if (!id.success || request.nextUrl.searchParams.size)
        return { response: new Response(null, { status: 400 }) };
      return archiveCatalogProperty(id.data, body as ArchivePropertyData["body"], token);
    },
    PROPERTY_ARCHIVE_STATUSES,
  );
}
