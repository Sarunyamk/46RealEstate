import { z } from "zod";
import {
  ATTRIBUTE_DATA_TYPES,
  ATTRIBUTE_MAX_OPTIONS,
  ATTRIBUTE_MAX_TYPES,
  ATTRIBUTE_MAX_TEXT_LENGTH,
  RESERVED_ATTRIBUTE_KEYS,
} from "../attribute-definition.constants.js";
import { PROPERTY_SCHEMA_MAX_PAGE } from "../property-schema.constants.js";
import {
  schemaKeySchema,
  schemaLabelSchema,
  schemaPageSchema,
  schemaPageSizeSchema,
} from "./property-schema-fields.schema.js";

const sortOrderSchema = z.int().nonnegative().max(2147483647);
const optionSchema = z.strictObject({
  key: schemaKeySchema,
  labelTh: schemaLabelSchema,
  labelEn: schemaLabelSchema,
  sortOrder: sortOrderSchema.default(0),
});
const fields = z.strictObject({
  key: schemaKeySchema,
  labelTh: schemaLabelSchema,
  labelEn: schemaLabelSchema,
  helpTh: z.string().trim().min(1).max(1000).optional(),
  helpEn: z.string().trim().min(1).max(1000).optional(),
  unitTh: z.string().trim().min(1).max(64).optional(),
  unitEn: z.string().trim().min(1).max(64).optional(),
  multiline: z.boolean().default(false),
  isRequired: z.boolean().default(false),
  isPublic: z.boolean().default(false),
  isFilterable: z.boolean().default(false),
  isSearchable: z.boolean().default(false),
  isComparable: z.boolean().default(false),
  sortOrder: sortOrderSchema.default(0),
  propertyTypeIds: z.array(z.uuid()).max(ATTRIBUTE_MAX_TYPES),
  options: z.array(optionSchema).max(ATTRIBUTE_MAX_OPTIONS).default([]),
});
const decimal = z.string().regex(/^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/);
const emptyValidation = z.strictObject({}).default({});
const input = z.discriminatedUnion("dataType", [
  fields.extend({
    dataType: z.literal("TEXT"),
    validation: z
      .strictObject({
        minLength: z.int().min(0).max(ATTRIBUTE_MAX_TEXT_LENGTH).optional(),
        maxLength: z.int().min(1).max(ATTRIBUTE_MAX_TEXT_LENGTH).optional(),
      })
      .default({}),
  }),
  fields.extend({
    dataType: z.literal("NUMBER"),
    validation: z
      .strictObject({
        min: decimal.optional(),
        max: decimal.optional(),
        integer: z.boolean().optional(),
      })
      .default({}),
  }),
  fields.extend({ dataType: z.literal("BOOLEAN"), validation: emptyValidation }),
  fields.extend({ dataType: z.literal("SINGLE_SELECT"), validation: emptyValidation }),
  fields.extend({
    dataType: z.literal("MULTI_SELECT"),
    validation: z
      .strictObject({
        minSelected: z.int().min(0).max(ATTRIBUTE_MAX_OPTIONS).optional(),
        maxSelected: z.int().min(1).max(ATTRIBUTE_MAX_OPTIONS).optional(),
      })
      .default({}),
  }),
  fields.extend({
    dataType: z.literal("DATE"),
    validation: z
      .strictObject({ min: z.iso.date().optional(), max: z.iso.date().optional() })
      .default({}),
  }),
]);

function scaledDecimal(value: string) {
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  const scaled = BigInt(whole! + fraction.padEnd(6, "0"));
  return value.startsWith("-") ? -scaled : scaled;
}

export const attributeDefinitionInputSchema = input.superRefine((value, context) => {
  const reject = (path: string[], message: string) =>
    context.addIssue({ code: "custom", path, message });
  if (RESERVED_ATTRIBUTE_KEYS.has(value.key.replaceAll("-", "")))
    reject(["key"], "Core fields are code-owned");
  if (
    !value.propertyTypeIds.length ||
    new Set(value.propertyTypeIds.map((id) => id.toLowerCase())).size !==
      value.propertyTypeIds.length
  )
    reject(["propertyTypeIds"], "Choose distinct active Property Types");
  if (new Set(value.options.map((option) => option.key)).size !== value.options.length)
    reject(["options"], "Option keys must be unique");
  const select = value.dataType === "SINGLE_SELECT" || value.dataType === "MULTI_SELECT";
  if (select !== value.options.length > 0)
    reject(["options"], "Only selection types require options");
  if (value.multiline && value.dataType !== "TEXT")
    reject(["multiline"], "Only text supports multiline");
  if (
    Boolean(value.unitTh) !== Boolean(value.unitEn) ||
    ((value.unitTh || value.unitEn) && value.dataType !== "NUMBER")
  )
    reject(["unitTh"], "Numeric units require both languages");
  if (!value.isPublic && (value.isFilterable || value.isSearchable || value.isComparable))
    reject(["isPublic"], "Discovery flags require public visibility");
  if (value.dataType === "TEXT") {
    const { minLength = 0, maxLength = ATTRIBUTE_MAX_TEXT_LENGTH } = value.validation;
    if (minLength > maxLength) reject(["validation"], "Minimum length exceeds maximum");
  }
  if (
    value.dataType === "NUMBER" &&
    value.validation.min !== undefined &&
    value.validation.max !== undefined &&
    decimal.safeParse(value.validation.min).success &&
    decimal.safeParse(value.validation.max).success &&
    scaledDecimal(value.validation.min) > scaledDecimal(value.validation.max)
  )
    reject(["validation"], "Minimum exceeds maximum");
  if (
    value.dataType === "DATE" &&
    value.validation.min &&
    value.validation.max &&
    value.validation.min > value.validation.max
  )
    reject(["validation"], "Minimum date exceeds maximum");
  if (value.dataType === "MULTI_SELECT") {
    const { minSelected = 0, maxSelected = value.options.length } = value.validation;
    if (minSelected > maxSelected || maxSelected > value.options.length)
      reject(["validation"], "Selection bounds exceed options");
  }
});
export type AttributeDefinitionInput = z.output<typeof attributeDefinitionInputSchema>;
// A full editable snapshot. Identity and data type are resolved from the locked definition.
export const attributeDefinitionUpdateSchema = z.strictObject({
  expectedVersion: z.int().min(1).max(2147483646),
  snapshot: fields.omit({ key: true }).extend({
    validation: z.union(input.options.map((type) => type.shape.validation)),
  }),
});
export type AttributeDefinitionUpdate = z.output<typeof attributeDefinitionUpdateSchema>;
export const attributeDefinitionUpdatedSchema = z.object({
  id: z.uuid(),
  versionId: z.uuid(),
  version: z.int().positive(),
});
export const attributeDefinitionCreatedSchema = z.object({
  id: z.uuid(),
  versionId: z.uuid(),
  version: z.literal(1),
});
export const attributeDefinitionRecordSchema = z.object({
  ...fields.shape,
  propertyTypes: z.array(
    z.object({
      id: z.uuid(),
      nameTh: schemaLabelSchema,
      nameEn: schemaLabelSchema,
      archived: z.boolean(),
    }),
  ),
  dataType: z.enum(ATTRIBUTE_DATA_TYPES),
  validation: z.record(z.string(), z.unknown()),
  id: z.uuid(),
  versionId: z.uuid(),
  version: z.int().positive(),
  createdById: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  versionCreatedAt: z.iso.datetime(),
  versionCreatedById: z.uuid(),
});
export type AttributeDefinitionRecord = z.output<typeof attributeDefinitionRecordSchema>;
export const attributeDefinitionListSchema = z.object({
  items: z.array(attributeDefinitionRecordSchema),
  page: schemaPageSchema,
  pageSize: schemaPageSizeSchema,
  totalItems: z.int().nonnegative(),
  totalPages: z.int().min(0).max(PROPERTY_SCHEMA_MAX_PAGE),
});
