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
  readProperty,
  updateProperty,
  archiveProperty,
  type ArchivePropertyData,
  type UpdatePropertyData,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";
import { readBackOfficeSessionToken } from "@/server/auth/session";
import {
  propertyEditorIdSchema,
  propertyEditorSchema,
} from "@/features/property-catalog/forms/property-editor.schema";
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
export function fetchCatalogProperty(id: string, token: string) {
  return readProperty({ ...getNestApiOptions(), auth: token, path: { propertyId: id } });
}
export function updateCatalogProperty(id: string, body: UpdatePropertyData["body"], token: string) {
  return updateProperty({ ...getNestApiOptions(), auth: token, path: { propertyId: id }, body });
}
export function archiveCatalogProperty(
  id: string,
  body: ArchivePropertyData["body"],
  token: string,
) {
  return archiveProperty({ ...getNestApiOptions(), auth: token, path: { propertyId: id }, body });
}
export async function readCatalogProperty(id: string) {
  const token = await readBackOfficeSessionToken();
  if (!token) return { status: "signed-out" } as const;
  if (!propertyEditorIdSchema.safeParse(id).success) return { status: "missing" } as const;
  try {
    const result = await fetchCatalogProperty(id, token);
    if (result.response?.ok && result.data) {
      const parsed = propertyEditorSchema.safeParse(result.data);
      if (parsed.success) return { status: "ok", data: parsed.data } as const;
    }
    if (result.response?.status === 401) return { status: "signed-out" } as const;
    if (result.response?.status === 403) return { status: "forbidden" } as const;
    if (result.response?.status === 404) return { status: "missing" } as const;
  } catch {
    /* The feature renders its private retry state. */
  }
  return { status: "unavailable" } as const;
}
