import { propertyAttributeMessages as labels } from "@/i18n/messages/back-office/property-attributes.th";
import type { PropertyAttributeViewItem } from "./schemas/property-attribute-view.schema";
const dates = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "UTC" });

export function formatPropertyAttributeValue(item: PropertyAttributeViewItem): string {
  if (!item.currentValue) return labels.unset;
  const { value } = item.currentValue;
  const { dataType, options } = item.definitionVersion;
  if (dataType === "BOOLEAN")
    return typeof value === "boolean" ? (value ? labels.yes : labels.no) : labels.invalidValue;
  if (dataType === "MULTI_SELECT")
    return Array.isArray(value)
      ? value.length
        ? value
            .map(
              (key) => options.find((option) => option.key === key)?.labelTh ?? labels.invalidValue,
            )
            .join(" · ")
        : labels.emptySelection
      : labels.invalidValue;
  if (typeof value !== "string") return labels.invalidValue;
  if (dataType === "SINGLE_SELECT")
    return options.find((option) => option.key === value)?.labelTh ?? labels.invalidValue;
  if (dataType === "DATE") {
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? labels.invalidValue : dates.format(date);
  }
  // Exact numeric strings never pass through Number; preserve decimal precision/representation.
  return value === "" ? labels.emptyText : value;
}
