import "server-only";
import {
  listAttributeDefinitions,
  createAttributeDefinition,
  type CreateAttributeDefinitionData,
  type ListAttributeDefinitionsData,
  type ListAttributeDefinitionsResponse,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";

export function readAttributeDefinitions(
  query: NonNullable<ListAttributeDefinitionsData["query"]> | null,
) {
  return readBackOfficeList<ListAttributeDefinitionsResponse>(
    query
      ? (token) => listAttributeDefinitions({ ...getNestApiOptions(), auth: token, query })
      : null,
  );
}

export function createAttributeDefinitionRecord(
  body: CreateAttributeDefinitionData["body"],
  token: string,
) {
  return createAttributeDefinition({ ...getNestApiOptions(), auth: token, body });
}
