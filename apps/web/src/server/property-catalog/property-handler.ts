import "server-only";
import type { NextRequest } from "next/server";
import type { CreatePropertyData } from "@46/api-client";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import {
  createCatalogProperty,
  fetchCatalogTypes,
  fetchPropertyProjects,
  fetchPropertyBuildings,
} from "@/server/api/properties";
import {
  projectPropertyProjectChoices,
  projectPropertyBuildingChoices,
} from "@/features/property-catalog/forms/property-context-choice.schema";
import { postCatalogMutation } from "./catalog-mutation";
import { getCatalogChoices } from "./catalog-choices";
const mutationStatuses = new Set([201, 400, 401, 403, 404, 409, 415, 503]);
export function postProperty(request: NextRequest) {
  return postCatalogMutation(
    request,
    (body, token) => createCatalogProperty(body as CreatePropertyData["body"], token),
    mutationStatuses,
  );
}
export function getCatalogTypeChoices(request: NextRequest) {
  return getCatalogChoices(request, fetchCatalogTypes, (data) => {
    const parsed = propertyTypeChoicePageSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  });
}
export function getPropertyProjectChoices(request: NextRequest) {
  return getCatalogChoices(request, fetchPropertyProjects, projectPropertyProjectChoices);
}
export function getPropertyBuildingChoices(request: NextRequest) {
  return getCatalogChoices(request, fetchPropertyBuildings, projectPropertyBuildingChoices);
}
