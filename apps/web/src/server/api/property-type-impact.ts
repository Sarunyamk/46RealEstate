import "server-only";
import { previewPropertyTypeChange, type PreviewPropertyTypeChangeData } from "@46/api-client";
import { getNestApiOptions } from "./config";

export function fetchPropertyTypeImpact(
  propertyId: string,
  body: PreviewPropertyTypeChangeData["body"],
  query: PreviewPropertyTypeChangeData["query"],
  token: string,
) {
  return previewPropertyTypeChange({
    ...getNestApiOptions(),
    auth: token,
    path: { propertyId },
    body,
    query,
  });
}
