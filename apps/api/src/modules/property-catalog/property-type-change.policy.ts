import type {
  PropertyTypeChangePreviewState,
  PropertyTypeChangePreviewDecision,
} from "./types/property-type-change.types.js";

export function decidePropertyTypeChangePreview(
  state: PropertyTypeChangePreviewState,
  expectedPropertyVersion: number,
): PropertyTypeChangePreviewDecision {
  if (state.propertyVersion !== expectedPropertyVersion) return { status: "stale-property" };
  if (!state.target) return { status: "missing-type" };
  if (state.target.archived && state.target.id !== state.currentPropertyTypeId)
    return { status: "archived-type" };
  return { status: "ready" };
}
