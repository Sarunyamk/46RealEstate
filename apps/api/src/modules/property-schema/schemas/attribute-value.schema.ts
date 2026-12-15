import { z } from "zod";
import {
  ATTRIBUTE_DATA_TYPES,
  ATTRIBUTE_MAX_OPTIONS,
  ATTRIBUTE_MAX_TEXT_LENGTH,
} from "../attribute-definition.constants.js";
import { schemaKeySchema } from "./property-schema-fields.schema.js";
import {
  attributeDecimalSchema,
  scaledAttributeDecimal,
  attributeValidationSchemas,
  attributeSelectionFitsOptions,
} from "./attribute-value-rules.schema.js";

export type AttributeValueRules = {
  dataType: (typeof ATTRIBUTE_DATA_TYPES)[number];
  validation: unknown;
  optionKeys: readonly string[];
};
export type ValidatedAttributeValue = string | boolean | string[];
export type AttributeValueValidationResult =
  | { status: "valid"; value: ValidatedAttributeValue }
  | { status: "invalid-definition" | "invalid-value" };
const optionKeysSchema = z
  .array(schemaKeySchema)
  .min(1)
  .max(ATTRIBUTE_MAX_OPTIONS)
  .refine((keys) => new Set(keys).size === keys.length);

export function attributeValueRulesAreValid(rules: AttributeValueRules): boolean {
  if (
    !Object.hasOwn(attributeValidationSchemas, rules.dataType) ||
    !Array.isArray(rules.optionKeys)
  )
    return false;
  const select = rules.dataType === "SINGLE_SELECT" || rules.dataType === "MULTI_SELECT";
  if (
    select ? !optionKeysSchema.safeParse(rules.optionKeys).success : rules.optionKeys.length !== 0
  )
    return false;
  if (rules.dataType === "MULTI_SELECT") {
    const parsed = attributeValidationSchemas.MULTI_SELECT.safeParse(rules.validation);
    return parsed.success && attributeSelectionFitsOptions(parsed.data, rules.optionKeys.length);
  }
  return attributeValidationSchemas[rules.dataType].safeParse(rules.validation).success;
}

// Equality is meaningful only for two values valid under the same supplied rules.
// Preserve the stored representation on a no-op; do not normalize a new value here.
export function attributeValuesEquivalent(
  rules: AttributeValueRules,
  before: unknown,
  after: unknown,
): boolean {
  const old = validateAttributeValue(rules, before),
    next = validateAttributeValue(rules, after);
  if (old.status !== "valid" || next.status !== "valid") return false;
  if (rules.dataType === "NUMBER")
    return (
      scaledAttributeDecimal(old.value as string) === scaledAttributeDecimal(next.value as string)
    );
  if (rules.dataType === "MULTI_SELECT") {
    const oldKeys = old.value as string[],
      nextKeys = next.value as string[];
    return oldKeys.length === nextKeys.length && oldKeys.every((key) => nextKeys.includes(key));
  }
  return old.value === next.value;
}

function parseValue(
  schema: z.ZodType<ValidatedAttributeValue>,
  value: unknown,
): AttributeValueValidationResult {
  const parsed = schema.safeParse(value);
  return parsed.success ? { status: "valid", value: parsed.data } : { status: "invalid-value" };
}

// Validate against the caller's exact saved version. No DB, lifecycle, authorization,
// version selection, coercion, trimming or implicit clearing is performed here.
export function validateAttributeValue(
  rules: AttributeValueRules,
  value: unknown,
): AttributeValueValidationResult {
  if (!attributeValueRulesAreValid(rules)) return { status: "invalid-definition" };
  switch (rules.dataType) {
    case "TEXT": {
      const config = attributeValidationSchemas.TEXT.safeParse(rules.validation);
      if (!config.success) return { status: "invalid-definition" };
      return parseValue(
        z
          .string()
          .min(config.data.minLength ?? 0)
          .max(config.data.maxLength ?? ATTRIBUTE_MAX_TEXT_LENGTH),
        value,
      );
    }
    case "NUMBER": {
      const config = attributeValidationSchemas.NUMBER.safeParse(rules.validation);
      if (!config.success) return { status: "invalid-definition" };
      const { min, max, integer } = config.data;
      const schema = attributeDecimalSchema.pipe(
        z.string().refine((candidate) => {
          const scaled = scaledAttributeDecimal(candidate);
          return (
            (!integer || scaled % 1000000n === 0n) &&
            (min === undefined || scaled >= scaledAttributeDecimal(min)) &&
            (max === undefined || scaled <= scaledAttributeDecimal(max))
          );
        }),
      );
      return parseValue(schema, value);
    }
    case "BOOLEAN":
      return attributeValidationSchemas.BOOLEAN.safeParse(rules.validation).success
        ? parseValue(z.boolean(), value)
        : { status: "invalid-definition" };
    case "SINGLE_SELECT":
      return attributeValidationSchemas.SINGLE_SELECT.safeParse(rules.validation).success
        ? parseValue(
            schemaKeySchema.refine((key) => rules.optionKeys.includes(key)),
            value,
          )
        : { status: "invalid-definition" };
    case "MULTI_SELECT": {
      const config = attributeValidationSchemas.MULTI_SELECT.safeParse(rules.validation);
      if (!config.success || !attributeSelectionFitsOptions(config.data, rules.optionKeys.length))
        return { status: "invalid-definition" };
      return parseValue(
        z
          .array(schemaKeySchema)
          .min(config.data.minSelected ?? 0)
          .max(config.data.maxSelected ?? rules.optionKeys.length)
          .refine(
            (keys) =>
              new Set(keys).size === keys.length &&
              keys.every((key) => rules.optionKeys.includes(key)),
          ),
        value,
      );
    }
    case "DATE": {
      const config = attributeValidationSchemas.DATE.safeParse(rules.validation);
      if (!config.success) return { status: "invalid-definition" };
      const { min, max } = config.data;
      return parseValue(
        z.iso.date().refine((date) => (!min || date >= min) && (!max || date <= max)),
        value,
      );
    }
    default:
      return { status: "invalid-definition" };
  }
}
