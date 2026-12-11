import "server-only";
import {
  createPropertyType,
  listPropertyTypes,
  updatePropertyType,
  archivePropertyType,
  type UpdatePropertyTypeData,
  type CreatePropertyTypeData,
  type ListPropertyTypesData,
  type ListPropertyTypesResponse,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";

export function readPropertyTypes(query: NonNullable<ListPropertyTypesData["query"]> | null) {
  return readBackOfficeList<ListPropertyTypesResponse>(
    query ? (token) => listPropertyTypes({ ...getNestApiOptions(), auth: token, query }) : null,
  );
}

export function fetchPropertyTypeChoices(
  query: NonNullable<ListPropertyTypesData["query"]>,
  token: string,
) {
  return listPropertyTypes({ ...getNestApiOptions(), auth: token, query });
}

export function createPropertyTypeRecord(body: CreatePropertyTypeData["body"], token: string) {
  return createPropertyType({ ...getNestApiOptions(), auth: token, body });
}

export function updatePropertyTypeRecord(
  typeId: string,
  body: UpdatePropertyTypeData["body"],
  token: string,
) {
  return updatePropertyType({ ...getNestApiOptions(), auth: token, path: { typeId }, body });
}

export function archivePropertyTypeRecord(typeId: string, token: string) {
  return archivePropertyType({ ...getNestApiOptions(), auth: token, path: { typeId } });
}
