export const projectsPath = "/th/back-office/projects";
export const createProjectPath = projectsPath + "/new";
export function projectListPath({
  page = 1,
  pageSize = 25,
  created = false,
}: { page?: number; pageSize?: number; created?: boolean } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (created) query.set("created", "1");
  return projectsPath + "?" + query;
}
