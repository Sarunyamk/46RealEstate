import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import {
  attributeFormDefaults,
  type AttributeDefinitionFormValues,
} from "./attribute-definition-form.schema";

export function attributeDefinitionInitialValues(
  record: ListAttributeDefinitionsResponse["items"][number],
): AttributeDefinitionFormValues {
  return {
    ...structuredClone(attributeFormDefaults),
    key: record.key,
    dataType: record.dataType,
    labelTh: record.labelTh,
    labelEn: record.labelEn,
    helpTh: record.helpTh ?? "",
    helpEn: record.helpEn ?? "",
    unitTh: record.unitTh ?? "",
    unitEn: record.unitEn ?? "",
    multiline: record.multiline,
    isRequired: record.isRequired,
    isPublic: record.isPublic,
    isFilterable: record.isFilterable,
    isSearchable: record.isSearchable,
    isComparable: record.isComparable,
    sortOrder: String(record.sortOrder),
    propertyTypeIds: [...record.propertyTypeIds],
    options: record.options.map(({ key, labelTh, labelEn }) => ({ key, labelTh, labelEn })),
    validation: {
      min: String(record.validation.min ?? ""),
      max: String(record.validation.max ?? ""),
      minLength: String(record.validation.minLength ?? ""),
      maxLength: String(record.validation.maxLength ?? ""),
      minSelected: String(record.validation.minSelected ?? ""),
      maxSelected: String(record.validation.maxSelected ?? ""),
      integer: record.validation.integer === true,
    },
  };
}
