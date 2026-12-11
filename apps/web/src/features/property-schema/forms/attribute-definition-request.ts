import type { CreateAttributeDefinitionData } from "@46/api-client";
import type { AttributeDefinitionFormValues } from "./attribute-definition-form.schema";

export function toAttributeDefinitionRequest(
  value: AttributeDefinitionFormValues,
): CreateAttributeDefinitionData["body"] {
  const { dataType, validation } = value;
  const base = {
    key: value.key,
    labelTh: value.labelTh,
    labelEn: value.labelEn,
    propertyTypeIds: value.propertyTypeIds,
    ...(value.helpTh && { helpTh: value.helpTh }),
    ...(value.helpEn && { helpEn: value.helpEn }),
    isRequired: value.isRequired,
    isPublic: value.isPublic,
    isFilterable: value.isPublic && value.isFilterable,
    isSearchable: value.isPublic && value.isSearchable,
    isComparable: value.isPublic && value.isComparable,
    sortOrder: Number(value.sortOrder),
  };
  const options = value.options.map((option, sortOrder) => ({ ...option, sortOrder }));
  switch (dataType) {
    case "TEXT":
      return {
        ...base,
        dataType,
        multiline: value.multiline,
        validation: {
          ...(validation.minLength && { minLength: Number(validation.minLength) }),
          ...(validation.maxLength && { maxLength: Number(validation.maxLength) }),
        },
      };
    case "NUMBER":
      return {
        ...base,
        dataType,
        ...(value.unitTh && { unitTh: value.unitTh, unitEn: value.unitEn }),
        validation: {
          ...(validation.min && { min: validation.min }),
          ...(validation.max && { max: validation.max }),
          integer: validation.integer,
        },
      };
    case "DATE":
      return {
        ...base,
        dataType,
        validation: {
          ...(validation.min && { min: validation.min }),
          ...(validation.max && { max: validation.max }),
        },
      };
    case "BOOLEAN":
      return { ...base, dataType };
    case "SINGLE_SELECT":
      return { ...base, dataType, options };
    case "MULTI_SELECT":
      return {
        ...base,
        dataType,
        options,
        validation: {
          ...(validation.minSelected && { minSelected: Number(validation.minSelected) }),
          ...(validation.maxSelected && { maxSelected: Number(validation.maxSelected) }),
        },
      };
  }
}
