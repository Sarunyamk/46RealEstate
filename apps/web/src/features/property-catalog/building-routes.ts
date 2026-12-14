export const buildingsPath = "/th/back-office/buildings";
export const createBuildingPath = buildingsPath + "/new";
export function buildingListPath({
  page = 1,
  pageSize = 25,
  created = false,
}: { page?: number; pageSize?: number; created?: boolean } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (created) query.set("created", "1");
  return buildingsPath + "?" + query;
}
