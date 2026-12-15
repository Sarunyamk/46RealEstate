import "server-only";
import {
  createProperty,
  listProperties,
  propertyTypeChoices,
  propertyProjectChoices,
  propertyBuildingChoices,
  type CreatePropertyData,
  type ListPropertiesData,
  type ListPropertiesResponse,
  type PropertyTypeChoicesData,
  type PropertyTypeChoicesResponse,
  type PropertyProjectChoicesResponse,
  type PropertyBuildingChoicesResponse,
  type PropertyProjectChoicesData,
  type PropertyBuildingChoicesData,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";
export function readCatalogProperties(query: NonNullable<ListPropertiesData["query"]> | null) {
  return readBackOfficeList<ListPropertiesResponse>(
    query ? (token) => listProperties({ ...getNestApiOptions(), auth: token, query }) : null,
  );
}
export function fetchCatalogTypes(
  query: NonNullable<PropertyTypeChoicesData["query"]>,
  token: string,
) {
  return propertyTypeChoices({ ...getNestApiOptions(), auth: token, query });
}
export function readCatalogTypes() {
  return readBackOfficeList<PropertyTypeChoicesResponse>((token) =>
    fetchCatalogTypes({ page: 1, pageSize: 25 }, token),
  );
}
export function createCatalogProperty(body: CreatePropertyData["body"], token: string) {
  return createProperty({ ...getNestApiOptions(), auth: token, body });
}
export function fetchPropertyProjects(
  query: NonNullable<PropertyProjectChoicesData["query"]>,
  token: string,
) {
  return propertyProjectChoices({ ...getNestApiOptions(), auth: token, query });
}
export function fetchPropertyBuildings(
  query: NonNullable<PropertyBuildingChoicesData["query"]>,
  token: string,
) {
  return propertyBuildingChoices({ ...getNestApiOptions(), auth: token, query });
}
export function readPropertyProjects() {
  return readBackOfficeList<PropertyProjectChoicesResponse>((token) =>
    fetchPropertyProjects({ page: 1, pageSize: 25 }, token),
  );
}
export function readPropertyBuildings() {
  return readBackOfficeList<PropertyBuildingChoicesResponse>((token) =>
    fetchPropertyBuildings({ page: 1, pageSize: 25 }, token),
  );
}
