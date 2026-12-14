import { backOfficePath, backOfficeTablePath } from "@/features/identity/back-office-routes";
export const propertyCatalogPath = `${backOfficePath}/properties`;
export const createPropertyPath = `${propertyCatalogPath}/new`;
export function propertyCatalogListPath({
  created = false,
  ...page
}: { created?: boolean; page?: number; pageSize?: number } = {}) {
  return backOfficeTablePath(
    created ? `${propertyCatalogPath}?created=1` : propertyCatalogPath,
    page,
  );
}
