import type { ProjectEditState, ProjectEditDecision } from "./types/project-edit.types.js";
import { CATALOG_VERSION_MAX } from "./property-catalog.constants.js";

export function decideProjectEdit(
  current: ProjectEditState,
  expectedVersion: number,
  names: Pick<ProjectEditState, "nameTh" | "nameEn">,
): ProjectEditDecision {
  if (current.archived) return { status: "archived-project" };
  if (current.version !== expectedVersion) return { status: "stale-project" };
  const changedFields = (["nameTh", "nameEn"] as const).filter(
    (field) => current[field] !== names[field],
  );
  if (!changedFields.length) return { status: "unchanged" };
  if (current.version === CATALOG_VERSION_MAX) return { status: "version-exhausted" };
  return { status: "apply", changedFields };
}
