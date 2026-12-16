import type {
  PropertyAttributeChange,
  PropertyAttributeWriteState,
  PropertyAttributeWriteDecision,
  PropertyAttributeChangePlan,
  PropertyAttributeValidationPort,
} from "./types/property-attribute-write.types.js";
import { PROPERTY_VERSION_MAX } from "./property-catalog.constants.js";

export function decidePropertyAttributeWrite(
  state: PropertyAttributeWriteState,
  expectedVersion: number,
  changes: readonly PropertyAttributeChange[],
  validation: PropertyAttributeValidationPort,
): PropertyAttributeWriteDecision {
  if (state.archived) return { status: "archived-property" };
  if (state.version !== expectedVersion) return { status: "stale-property" };
  const fields = new Map(state.fields.map((field) => [field.definitionId, field]));
  const plans: PropertyAttributeChangePlan[] = [];
  for (const change of changes) {
    const field = fields.get(change.definitionId);
    if (!field) return { status: "missing-attribute" };
    if (change.operation === "clear") {
      if (field.current)
        plans.push({
          operation: "clear",
          definitionId: field.definitionId,
          retireId: field.current.id,
        });
      continue;
    }
    if (field.deprecated) return { status: "inactive-attribute" };
    const adopting = change.operation === "adopt";
    if (
      adopting &&
      (!field.current ||
        !field.latest ||
        field.latest.versionId === field.current.version.versionId)
    )
      return { status: "stale-attribute" };
    if (adopting && field.current?.version.dataType !== field.latest?.dataType)
      return { status: "busy" }; // Definition data type is immutable across snapshots.
    const version = adopting ? field.latest : (field.current?.version ?? field.latest);
    if (!version) return { status: "busy" };
    if (version.versionId !== change.definitionVersionId) return { status: "stale-attribute" };
    if (!version.propertyTypeIds.includes(state.propertyTypeId))
      return { status: "inapplicable-attribute" };
    if (!validation.rulesAreValid(version)) return { status: "busy" };
    const parsed = validation.validate(version, change.value);
    if (parsed.status !== "valid") return { status: "invalid-input" };
    if (field.current) {
      if (validation.validate(field.current.version, field.current.value).status !== "valid")
        return { status: "busy" };
      if (!adopting && validation.equivalent(version, field.current.value, parsed.value)) continue;
    }
    plans.push({
      operation: change.operation,
      definitionId: field.definitionId,
      definitionVersionId: version.versionId,
      value: parsed.value,
      retireId: field.current?.id ?? null,
    });
  }
  if (!plans.length) return { status: "unchanged" };
  if (state.version === PROPERTY_VERSION_MAX) return { status: "version-exhausted" };
  return { status: "apply", changes: plans };
}
