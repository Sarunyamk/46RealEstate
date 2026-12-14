import "server-only";
import type { NextRequest } from "next/server";
import type { CreateProjectData } from "@46/api-client";
import { createCatalogProject } from "@/server/api/projects";
import { postCatalogMutation } from "./catalog-mutation";
const statuses = new Set([201, 400, 401, 403, 415, 503]);
export function postProject(request: NextRequest) {
  return postCatalogMutation(
    request,
    (body, token) => createCatalogProject(body as CreateProjectData["body"], token),
    statuses,
  );
}
