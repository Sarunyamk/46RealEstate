import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import type { PropertyAttributeFormValues } from "./property-attribute-form.schema";

export function attributeAdoptionTarget(
  item: PropertyAttributeEditorItem,
): PropertyAttributeEditorItem | null {
  const target = item.newerVersion;
  if (
    !item.currentValue ||
    item.deprecated ||
    !target ||
    target.version <= item.definitionVersion.version ||
    target.dataType !== item.definitionVersion.dataType
  )
    return null;
  return { ...item, definitionVersion: target, newerVersion: null };
}
export function attributeAdoptionDraft(
  item: PropertyAttributeEditorItem,
  draft: PropertyAttributeFormValues["entries"][number],
): PropertyAttributeFormValues {
  const target = item.newerVersion!,
    keys = new Set(target.options.map((option) => option.key));
  let value = draft.value;
  if (target.dataType === "SINGLE_SELECT")
    value = typeof value === "string" && keys.has(value) ? value : "";
  if (target.dataType === "MULTI_SELECT")
    value = Array.isArray(value) ? value.filter((key) => keys.has(key)) : [];
  return { entries: [{ intent: "set", value: Array.isArray(value) ? [...value] : value }] };
}
export function removedAttributeChoices(
  item: PropertyAttributeEditorItem,
  draft: PropertyAttributeFormValues["entries"][number],
): string[] {
  if (!item.newerVersion || !item.definitionVersion.dataType.includes("SELECT")) return [];
  const keys = new Set(item.newerVersion.options.map((option) => option.key));
  return (Array.isArray(draft.value) ? draft.value : [draft.value])
    .filter((key) => key !== "" && !keys.has(key))
    .map(
      (key) => item.definitionVersion.options.find((option) => option.key === key)?.labelTh ?? key,
    );
}
