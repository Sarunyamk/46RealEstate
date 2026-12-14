import "server-only";
import {
  createProperty,
  listProperties,
  propertyTypeChoices,
  type CreatePropertyData,
  type ListPropertiesData,
  type ListPropertiesResponse,
  type PropertyTypeChoicesData,
  type PropertyTypeChoicesResponse,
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
