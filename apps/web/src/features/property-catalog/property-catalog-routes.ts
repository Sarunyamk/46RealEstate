import { backOfficePath, backOfficeTablePath } from "@/features/identity/back-office-routes";
export const propertyCatalogPath = `${backOfficePath}/properties`;
export const createPropertyPath = `${propertyCatalogPath}/new`;
export const editPropertyPath = (id: string) =>
  `${propertyCatalogPath}/${encodeURIComponent(id)}/edit`;
export function propertyCatalogListPath({
  created = false,
  updated = false,
  ...page
}: { created?: boolean; updated?: boolean; page?: number; pageSize?: number } = {}) {
  return backOfficeTablePath(
    created
      ? `${propertyCatalogPath}?created=1`
      : updated
        ? `${propertyCatalogPath}?updated=1`
        : propertyCatalogPath,
    page,
  );
}
