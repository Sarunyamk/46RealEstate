import "server-only";
import {
  createBuilding,
  listBuildings,
  buildingProjectChoices,
  type CreateBuildingData,
  type ListBuildingsData,
  type ListBuildingsResponse,
  type BuildingProjectChoicesData,
  type BuildingProjectChoicesResponse,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";
export function readBuildings(query: NonNullable<ListBuildingsData["query"]> | null) {
  return readBackOfficeList<ListBuildingsResponse>(
    query ? (token) => listBuildings({ ...getNestApiOptions(), auth: token, query }) : null,
  );
}
export function fetchBuildingProjects(
  query: NonNullable<BuildingProjectChoicesData["query"]>,
  token: string,
) {
  return buildingProjectChoices({ ...getNestApiOptions(), auth: token, query });
}
export function readBuildingProjects() {
  return readBackOfficeList<BuildingProjectChoicesResponse>((token) =>
    fetchBuildingProjects({ page: 1, pageSize: 25 }, token),
  );
}
export function createCatalogBuilding(body: CreateBuildingData["body"], token: string) {
  return createBuilding({ ...getNestApiOptions(), auth: token, body });
}
