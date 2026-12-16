import { backOfficePath, backOfficeTablePath } from "@/features/identity/back-office-routes";
export const propertyCatalogPath = `${backOfficePath}/properties`;
export const createPropertyPath = `${propertyCatalogPath}/new`;
export const propertyAttributesPath = (id: string) =>
  `${propertyCatalogPath}/${encodeURIComponent(id)}/attributes`;
export const editPropertyPath = (id: string) =>
  `${propertyCatalogPath}/${encodeURIComponent(id)}/edit`;
export function propertyCatalogListPath({
  created = false,
  updated = false,
  archived = false,
  ...page
}: {
  created?: boolean;
  updated?: boolean;
  archived?: boolean;
  page?: number;
  pageSize?: number;
} = {}) {
  return backOfficeTablePath(
    archived
      ? `${propertyCatalogPath}?archived=1`
      : created
        ? `${propertyCatalogPath}?created=1`
        : updated
          ? `${propertyCatalogPath}?updated=1`
          : propertyCatalogPath,
    page,
  );
}
