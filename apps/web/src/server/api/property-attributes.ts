import "server-only";
import {
  readPropertyAttributes,
  writePropertyAttributes,
  type ReadPropertyAttributesData,
  type WritePropertyAttributesData,
} from "@46/api-client";
import { readBackOfficeSessionToken } from "@/server/auth/session";
import { propertyEditorIdSchema } from "@/features/property-catalog/forms/property-editor.schema";
import { projectPropertyAttributeView } from "@/features/property-catalog/schemas/property-attribute-view.schema";
import { getNestApiOptions } from "./config";
import { projectPropertyAttributeEditor } from "@/features/property-catalog/schemas/property-attribute-editor.schema";

export function fetchCatalogPropertyAttributes(
  id: string,
  query: ReadPropertyAttributesData["query"],
  token: string,
) {
  return readPropertyAttributes({
    ...getNestApiOptions(),
    auth: token,
    path: { propertyId: id },
    query,
  });
}
export function writeCatalogPropertyAttributes(
  id: string,
  body: WritePropertyAttributesData["body"],
  token: string,
) {
  return writePropertyAttributes({
    ...getNestApiOptions(),
    auth: token,
    path: { propertyId: id },
    body,
  });
}

export async function readCatalogPropertyAttributes(
  id: string,
  query: ReadPropertyAttributesData["query"] | null,
  edit = false,
) {
  const token = await readBackOfficeSessionToken();
  if (!token) return { status: "signed-out" } as const;
  if (!propertyEditorIdSchema.safeParse(id).success) return { status: "missing" } as const;
  if (!query) return { status: "invalid-query" } as const;
  try {
    const result = await fetchCatalogPropertyAttributes(id, query, token);
    if (result.response?.ok && result.data) {
      if (edit) {
        const view = projectPropertyAttributeEditor(result.data);
        if (view.success) return { status: "ok", mode: "edit", data: view.data } as const;
      } else {
        const view = projectPropertyAttributeView(result.data);
        if (view.success) return { status: "ok", mode: "read", data: view.data } as const;
      }
    }
    switch (result.response?.status) {
      case 400:
        return { status: "invalid-query" } as const;
      case 401:
        return { status: "signed-out" } as const;
      case 403:
        return { status: "forbidden" } as const;
      case 404:
        return { status: "missing" } as const;
    }
  } catch {
    /* Private retry state; never return upstream payloads or tokens. */
  }
  return { status: "unavailable" } as const;
}
