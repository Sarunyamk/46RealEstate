import { z } from "zod";
import type { WritePropertyAttributesData } from "@46/api-client";
import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import { attributeDecimalInputPattern } from "@/features/property-schema/forms/attribute-definition-form.schema";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";
import { propertyAttributeAdoptionMessages as adoptionLabels } from "@/i18n/messages/back-office/property-attribute-adoption.th";
const entry = z.object({
  intent: z.enum(["keep", "set", "clear", "adopt"]),
  value: z.union([z.string(), z.array(z.string())]),
});
export type PropertyAttributeFormValues = { entries: z.output<typeof entry>[] };
export function attributeFormEntry(item: PropertyAttributeEditorItem): z.output<typeof entry> {
  const value = item.currentValue?.value;
  return {
    intent: "keep",
    value:
      typeof value === "boolean"
        ? String(value)
        : (value ?? (item.definitionVersion.dataType === "MULTI_SELECT" ? [] : "")),
  };
}
export function propertyAttributeFormSchema(items: PropertyAttributeEditorItem[]) {
  return z.object({ entries: z.array(entry).length(items.length) }).superRefine((form, context) => {
    for (const [index, input] of form.entries.entries()) {
      if (input.intent !== "set" && input.intent !== "adopt") continue;
      const item = items[index]!,
        definition = input.intent === "adopt" ? item.newerVersion : item.definitionVersion;
      if (
        !definition ||
        (input.intent === "adopt" &&
          (!item.currentValue ||
            item.deprecated ||
            definition.version <= item.definitionVersion.version ||
            definition.dataType !== item.definitionVersion.dataType))
      ) {
        context.addIssue({
          code: "custom",
          path: ["entries", index, "value"],
          message: adoptionLabels.invalid,
        });
        continue;
      }
      const rules = definition.validation;
      let schema: z.ZodType;
      switch (definition.dataType) {
        case "TEXT":
          schema = z
            .string()
            .min(rules.minLength ?? 0)
            .max(rules.maxLength ?? 10000);
          break;
        case "NUMBER":
          schema = z.string().regex(attributeDecimalInputPattern);
          break; // Exact numeric range/integer decisions remain authoritative in Nest.
        case "BOOLEAN":
          schema = z.enum(["true", "false"]);
          break;
        case "SINGLE_SELECT":
          schema = z
            .string()
            .refine((value) => definition.options.some((option) => option.key === value));
          break;
        case "MULTI_SELECT":
          schema = z
            .array(
              z
                .string()
                .refine((value) => definition.options.some((option) => option.key === value)),
            )
            .min(rules.minSelected ?? 0)
            .max(rules.maxSelected ?? 50)
            .refine((value) => new Set(value).size === value.length);
          break;
        case "DATE":
          schema = z.iso
            .date()
            .refine(
              (value) => (!rules.min || value >= rules.min) && (!rules.max || value <= rules.max),
            );
          break;
      }
      if (item.deprecated || !schema.safeParse(input.value).success)
        context.addIssue({
          code: "custom",
          path: ["entries", index, "value"],
          message: item.deprecated
            ? labels.deprecated
            : definition.dataType === "NUMBER"
              ? labels.numberInvalid
              : definition.dataType === "DATE"
                ? labels.dateInvalid
                : definition.dataType === "TEXT"
                  ? labels.textInvalid
                  : definition.dataType === "MULTI_SELECT"
                    ? labels.selectionInvalid
                    : labels.choiceInvalid,
        });
    }
  });
}
export function propertyAttributeWriteRequest(
  items: PropertyAttributeEditorItem[],
  form: PropertyAttributeFormValues,
  version: number,
): WritePropertyAttributesData["body"] {
  return {
    expectedPropertyVersion: version,
    changes: form.entries.flatMap<WritePropertyAttributesData["body"]["changes"][number]>(
      (entry, index) => {
        const item = items[index]!;
        if (entry.intent === "keep") return [];
        if (entry.intent === "clear")
          return [{ operation: "clear" as const, definitionId: item.definitionId }];
        return [
          {
            operation: entry.intent === "adopt" ? ("adopt" as const) : ("set" as const),
            definitionId: item.definitionId,
            definitionVersionId:
              entry.intent === "adopt"
                ? item.newerVersion!.versionId
                : item.definitionVersion.versionId,
            value:
              item.definitionVersion.dataType === "BOOLEAN" ? entry.value === "true" : entry.value,
          },
        ];
      },
    ),
  };
}
