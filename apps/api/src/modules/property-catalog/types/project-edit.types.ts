export interface ProjectEditState {
  nameTh: string;
  nameEn: string;
  version: number;
  archived: boolean;
}
export type ProjectEditDecision =
  | { status: "unchanged" }
  | { status: "archived-project" | "stale-project" | "version-exhausted" }
  | { status: "apply"; changedFields: ("nameTh" | "nameEn")[] };
