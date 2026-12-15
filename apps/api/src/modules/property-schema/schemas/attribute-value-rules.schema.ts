import { z } from "zod";
import {
  ATTRIBUTE_MAX_OPTIONS,
  ATTRIBUTE_MAX_TEXT_LENGTH,
} from "../attribute-definition.constants.js";

export const attributeDecimalSchema = z.string().regex(/^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/);

// Only call after attributeDecimalSchema succeeds; never round through JS number.
export function scaledAttributeDecimal(value: string) {
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  const scaled = BigInt(whole! + fraction.padEnd(6, "0"));
  return value.startsWith("-") ? -scaled : scaled;
}

const text = z
  .strictObject({
    minLength: z.int().min(0).max(ATTRIBUTE_MAX_TEXT_LENGTH).optional(),
    maxLength: z.int().min(1).max(ATTRIBUTE_MAX_TEXT_LENGTH).optional(),
  })
  .refine((value) => (value.minLength ?? 0) <= (value.maxLength ?? ATTRIBUTE_MAX_TEXT_LENGTH), {
    message: "Minimum length exceeds maximum",
  })
  .default({});
const number = z
  .strictObject({
    min: attributeDecimalSchema.optional(),
    max: attributeDecimalSchema.optional(),
    integer: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.min === undefined ||
      value.max === undefined ||
      !attributeDecimalSchema.safeParse(value.min).success ||
      !attributeDecimalSchema.safeParse(value.max).success ||
      scaledAttributeDecimal(value.min) <= scaledAttributeDecimal(value.max),
    {
      message: "Minimum exceeds maximum",
    },
  )
  .default({});
const empty = z.strictObject({}).default({});
const multi = z
  .strictObject({
    minSelected: z.int().min(0).max(ATTRIBUTE_MAX_OPTIONS).optional(),
    maxSelected: z.int().min(1).max(ATTRIBUTE_MAX_OPTIONS).optional(),
  })
  .refine((value) => (value.minSelected ?? 0) <= (value.maxSelected ?? ATTRIBUTE_MAX_OPTIONS), {
    message: "Minimum selections exceeds maximum",
  })
  .default({});
const date = z
  .strictObject({ min: z.iso.date().optional(), max: z.iso.date().optional() })
  .refine((value) => !value.min || !value.max || value.min <= value.max, {
    message: "Minimum date exceeds maximum",
  })
  .default({});

// One owned configuration contract for definition intake/revision and saved-value validation.
export const attributeValidationSchemas = {
  TEXT: text,
  NUMBER: number,
  BOOLEAN: empty,
  SINGLE_SELECT: empty,
  MULTI_SELECT: multi,
  DATE: date,
} as const;

export function attributeSelectionFitsOptions(rules: z.output<typeof multi>, optionCount: number) {
  const maximum = rules.maxSelected ?? optionCount;
  return (rules.minSelected ?? 0) <= maximum && maximum <= optionCount;
}
