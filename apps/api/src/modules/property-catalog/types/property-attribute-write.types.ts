import type {
  AttributeValueRules,
  ValidatedAttributeValue,
  AttributeValueValidationResult,
} from "#api/modules/property-schema/schemas/attribute-value.schema";

export interface PropertyAttributeValidationPort {
  rulesAreValid(rules: AttributeValueRules): boolean;
  validate(rules: AttributeValueRules, value: unknown): AttributeValueValidationResult;
  equivalent(rules: AttributeValueRules, before: unknown, after: unknown): boolean;
}

export type PropertyAttributeChange =
  | {
      operation: "set" | "adopt";
      definitionId: string;
      definitionVersionId: string;
      value: unknown;
    }
  | { operation: "clear"; definitionId: string };
export interface PropertyAttributeVersionState extends AttributeValueRules {
  versionId: string;
  propertyTypeIds: readonly string[];
}
export interface PropertyAttributeFieldState {
  definitionId: string;
  deprecated: boolean;
  latest: PropertyAttributeVersionState | null;
  current: { id: string; version: PropertyAttributeVersionState; value: unknown } | null;
}
export interface PropertyAttributeWriteState {
  version: number;
  archived: boolean;
  propertyTypeId: string;
  fields: PropertyAttributeFieldState[];
}
export type PropertyAttributeChangePlan =
  | {
      operation: "set" | "adopt";
      definitionId: string;
      definitionVersionId: string;
      value: ValidatedAttributeValue;
      retireId: string | null;
    }
  | { operation: "clear"; definitionId: string; retireId: string };
export type PropertyAttributeWriteDecision =
  | { status: "apply"; changes: PropertyAttributeChangePlan[] }
  | { status: "unchanged" }
  | {
      status:
        | "archived-property"
        | "stale-property"
        | "version-exhausted"
        | "missing-attribute"
        | "stale-attribute"
        | "inactive-attribute"
        | "inapplicable-attribute"
        | "invalid-input"
        | "busy";
    };
