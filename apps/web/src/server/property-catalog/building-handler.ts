import "server-only";
import type { NextRequest } from "next/server";
import type { CreateBuildingData } from "@46/api-client";
import { createCatalogBuilding, fetchBuildingProjects } from "@/server/api/buildings";
import {
  buildingProjectChoicePageSchema,
  toBuildingProjectReferencePage,
} from "@/features/property-catalog/forms/building-project-choice.schema";
import { postCatalogMutation } from "./catalog-mutation";
import { getCatalogChoices } from "./catalog-choices";
const statuses = new Set([201, 400, 401, 403, 404, 409, 415, 503]);
export function postBuilding(request: NextRequest) {
  return postCatalogMutation(
    request,
    (body, token) => createCatalogBuilding(body as CreateBuildingData["body"], token),
    statuses,
  );
}
export function getBuildingProjectChoices(request: NextRequest) {
  return getCatalogChoices(request, fetchBuildingProjects, (data) => {
    const parsed = buildingProjectChoicePageSchema.safeParse(data);
    return parsed.success ? toBuildingProjectReferencePage(parsed.data) : null;
  });
}
