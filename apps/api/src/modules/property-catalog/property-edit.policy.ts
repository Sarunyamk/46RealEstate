import type {
  PropertyEditState,
  PropertyEditDecision,
} from "./interfaces/property-catalog-repository.interface.js";
import type { PropertySnapshot, PropertyUpdate } from "./schemas/property-edit.schema.js";
import { PROPERTY_VERSION_MAX } from "./property-catalog.constants.js";
function exactArea(value: string | null) {
  if (value === null) return null;
  const [integer, fraction = ""] = value.split(".");
  return `${integer}.${fraction.padEnd(6, "0")}`;
}
export function decidePropertyEdit(
  current: PropertyEditState,
  input: PropertyUpdate,
): PropertyEditDecision {
  if (current.archived) return { status: "archived-property" };
  if (current.version !== input.expectedVersion) return { status: "stale-property" };
  if (!current.targetPropertyTypeExists) return { status: "missing-type" };
  if (
    current.attributeRetirementConfirmationKey !== (input.attributeRetirementConfirmation ?? null)
  )
    return { status: "attribute-confirmation-required" };
  const before = { ...current.snapshot, areaSqm: exactArea(current.snapshot.areaSqm) };
  const after: PropertySnapshot = {
    ...input.snapshot,
    areaSqm: exactArea(input.snapshot.areaSqm),
    bedrooms: input.snapshot.bedrooms === undefined ? before.bedrooms : input.snapshot.bedrooms,
    bathrooms: input.snapshot.bathrooms === undefined ? before.bathrooms : input.snapshot.bathrooms,
    floorLabel:
      input.snapshot.floorLabel === undefined ? before.floorLabel : input.snapshot.floorLabel,
  };
  const fields = Object.keys(before) as (keyof PropertySnapshot)[];
  const changedFields = fields.filter((field) => before[field] !== after[field]);
  if (!changedFields.length) return { status: "unchanged" };
  if (current.version === PROPERTY_VERSION_MAX) return { status: "version-exhausted" };
  return {
    status: "apply",
    snapshot: after,
    changedFields,
    checkType: before.propertyTypeId !== after.propertyTypeId,
    checkContext:
      before.directProjectId !== after.directProjectId || before.buildingId !== after.buildingId,
  };
}
