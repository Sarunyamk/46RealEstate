import "server-only";
import {
  createProject,
  listProjects,
  type CreateProjectData,
  type ListProjectsData,
  type ListProjectsResponse,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";
export function readProjects(query: NonNullable<ListProjectsData["query"]> | null) {
  return readBackOfficeList<ListProjectsResponse>(
    query ? (token) => listProjects({ ...getNestApiOptions(), auth: token, query }) : null,
  );
}
export function createCatalogProject(body: CreateProjectData["body"], token: string) {
  return createProject({ ...getNestApiOptions(), auth: token, body });
}
