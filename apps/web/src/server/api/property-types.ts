import "server-only";
import {
  createPropertyType,
  listPropertyTypes,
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

export function createPropertyTypeRecord(body: CreatePropertyTypeData["body"], token: string) {
  return createPropertyType({ ...getNestApiOptions(), auth: token, body });
}
