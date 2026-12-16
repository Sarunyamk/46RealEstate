export interface PropertyTypeChangePreviewState {
  propertyVersion: number;
  currentPropertyTypeId: string;
  target: { id: string; archived: boolean } | null;
}
export type PropertyTypeChangePreviewDecision =
  | { status: "ready" }
  | { status: "stale-property" | "missing-type" | "archived-type" };
