import { z } from "zod";
import type { CreateAttributeDefinitionData } from "@46/api-client";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";

export const attributeDataTypes = Object.keys(
  labels.dataTypes,
) as CreateAttributeDefinitionData["body"]["dataType"][];
const key = z
  .string()
  .trim()
  .max(64, labels.tooLong)
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, labels.invalidKey);
const label = z.string().trim().min(1, labels.requiredField).max(160, labels.tooLong);
const integer = /^(?:0|[1-9]\d*)$/;
export const attributeDecimalInputPattern = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/;
export const attributeDefinitionFormSchema = z
  .object({
    key,
    labelTh: label,
    labelEn: label,
    dataType: z.enum(attributeDataTypes),
    helpTh: z.string().trim().max(1000, labels.tooLong),
    helpEn: z.string().trim().max(1000, labels.tooLong),
    unitTh: z.string().trim(),
    unitEn: z.string().trim(),
    sortOrder: z.string(),
    multiline: z.boolean(),
    isRequired: z.boolean(),
    isPublic: z.boolean(),
    isFilterable: z.boolean(),
    isSearchable: z.boolean(),
    isComparable: z.boolean(),
    propertyTypeIds: z
      .array(z.uuid())
      .min(1, labels.chooseAtLeastOne)
      .max(50, labels.chooseTypesHint),
    options: z.array(
      z.object({ key: z.string().trim(), labelTh: z.string().trim(), labelEn: z.string().trim() }),
    ),
    validation: z.object({
      min: z.string(),
      max: z.string(),
      minLength: z.string(),
      maxLength: z.string(),
      minSelected: z.string(),
      maxSelected: z.string(),
      integer: z.boolean(),
    }),
  })
  .superRefine((value, context) => {
    const error = (path: (string | number)[], message: string) =>
      context.addIssue({ code: "custom", path, message });
    const checkInteger = (field: string, text: string, max: number) => {
      if (text && (!integer.test(text) || Number(text) > max))
        error(["validation", field], labels.invalidNumber);
    };
    if (!integer.test(value.sortOrder) || Number(value.sortOrder) > 2147483647)
      error(["sortOrder"], labels.invalidNumber);
    if (value.dataType === "TEXT") {
      checkInteger("minLength", value.validation.minLength, 10000);
      checkInteger("maxLength", value.validation.maxLength, 10000);
      if (
        value.validation.maxLength === "0" ||
        (value.validation.minLength &&
          value.validation.maxLength &&
          Number(value.validation.minLength) > Number(value.validation.maxLength))
      )
        error(["validation", "maxLength"], labels.invalidBounds);
    }
    if (value.dataType === "NUMBER") {
      for (const field of ["min", "max"] as const)
        if (value.validation[field] && !attributeDecimalInputPattern.test(value.validation[field]))
          error(["validation", field], labels.invalidNumber);
      if (Boolean(value.unitTh) !== Boolean(value.unitEn)) error(["unitTh"], labels.unitPair);
      if (value.unitTh.length > 64 || value.unitEn.length > 64) error(["unitTh"], labels.tooLong);
    }
    if (value.dataType === "DATE") {
      for (const field of ["min", "max"] as const)
        if (value.validation[field] && !z.iso.date().safeParse(value.validation[field]).success)
          error(["validation", field], labels.invalidDate);
      if (
        value.validation.min &&
        value.validation.max &&
        value.validation.min > value.validation.max
      )
        error(["validation", "max"], labels.invalidBounds);
    }
    if (value.dataType.endsWith("SELECT")) {
      if (!value.options.length || value.options.length > 50)
        error(["options"], labels.optionsRequired);
      const seen = new Set<string>();
      value.options.forEach((option, index) => {
        for (const [field, schema] of [
          ["key", key],
          ["labelTh", label],
          ["labelEn", label],
        ] as const) {
          const result = schema.safeParse(option[field]);
          if (!result.success) error(["options", index, field], result.error.issues[0]!.message);
        }
        if (seen.has(option.key)) error(["options", index, "key"], labels.duplicateOption);
        seen.add(option.key);
      });
      if (value.dataType === "MULTI_SELECT") {
        checkInteger("minSelected", value.validation.minSelected, value.options.length);
        checkInteger("maxSelected", value.validation.maxSelected, value.options.length);
        if (
          value.validation.maxSelected === "0" ||
          (value.validation.minSelected &&
            value.validation.maxSelected &&
            Number(value.validation.minSelected) > Number(value.validation.maxSelected))
        )
          error(["validation", "maxSelected"], labels.invalidSelections);
      }
    }
  });
export type AttributeDefinitionFormValues = z.output<typeof attributeDefinitionFormSchema>;
export const emptyAttributeOption = () => ({ key: "", labelTh: "", labelEn: "" });
export const attributeFormDefaults: AttributeDefinitionFormValues = {
  key: "",
  labelTh: "",
  labelEn: "",
  dataType: "TEXT",
  helpTh: "",
  helpEn: "",
  unitTh: "",
  unitEn: "",
  sortOrder: "0",
  multiline: false,
  isRequired: false,
  isPublic: false,
  isFilterable: false,
  isSearchable: false,
  isComparable: false,
  propertyTypeIds: [],
  options: [],
  validation: {
    min: "",
    max: "",
    minLength: "",
    maxLength: "",
    minSelected: "",
    maxSelected: "",
    integer: false,
  },
};
