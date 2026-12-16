"use client";
import { useFormContext, useWatch } from "react-hook-form";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Button } from "@46/ui/button";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";
import { propertyAttributeMessages as readLabels } from "@/i18n/messages/back-office/property-attributes.th";
import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import { formatPropertyAttributeValue } from "../property-attribute-presentation";
import {
  attributeFormEntry,
  type PropertyAttributeFormValues,
} from "./property-attribute-form.schema";
import { PropertyAttributeInput } from "./property-attribute-input";
import { PropertyAttributeAdoptionDialog } from "./property-attribute-adoption-dialog";
import { PropertyAttributeRuleHints } from "../components/property-attribute-rule-hints";
import { propertyAttributeAdoptionMessages as adoptionLabels } from "@/i18n/messages/back-office/property-attribute-adoption.th";

export function PropertyAttributeEditField({
  item,
  index,
  busy,
}: {
  item: PropertyAttributeEditorItem;
  index: number;
  busy: boolean;
}) {
  const form = useFormContext<PropertyAttributeFormValues>(),
    intent = useWatch({ control: form.control, name: `entries.${index}.intent` });
  const error = form.formState.errors.entries?.[index]?.value,
    id = `attribute-value-${index}`,
    definition =
      intent === "adopt" && item.newerVersion ? item.newerVersion : item.definitionVersion;
  const editing =
    intent !== "clear" &&
    !item.deprecated &&
    (!!item.currentValue || intent === "set" || intent === "adopt");
  const selectedItem = { ...item, definitionVersion: definition };
  return (
    <Field
      data-invalid={!!error}
      className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <FieldLabel
        id={id + "-label"}
        htmlFor={definition.dataType === "MULTI_SELECT" ? undefined : id}
        className="text-lg font-semibold wrap-anywhere"
      >
        {definition.labelTh}
      </FieldLabel>
      {definition.helpTh && (
        <p className="text-sm whitespace-pre-wrap text-muted-foreground wrap-anywhere">
          {definition.helpTh}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {intent === "adopt"
          ? adoptionLabels.staged
          : item.currentValue
            ? labels.savedVersion
            : readLabels.currentVersion}{" "}
        {definition.version}
      </p>
      {definition.isRequired && (
        <p className="text-sm text-muted-foreground">{readLabels.required}</p>
      )}
      {editing ? (
        <PropertyAttributeInput
          form={form}
          item={selectedItem}
          index={index}
          id={id}
          disabled={busy}
          invalid={!!error}
        />
      ) : (
        <p className="rounded-lg bg-muted/50 p-4 whitespace-pre-wrap wrap-anywhere">
          {intent === "clear" ? labels.clearing : formatPropertyAttributeValue(item)}
        </p>
      )}
      <PropertyAttributeRuleHints definition={definition} />
      {definition.dataType === "NUMBER" && (
        <p className="text-sm text-muted-foreground">{labels.rangeHint}</p>
      )}
      {error && <FieldError id={id + "-error"} errors={[error]} />}
      {item.deprecated && <p className="text-sm text-muted-foreground">{labels.deprecated}</p>}
      {intent === "adopt" ? (
        <p className="text-sm text-muted-foreground">{adoptionLabels.notSaved}</p>
      ) : (
        item.newerVersion && <p className="text-sm text-muted-foreground">{labels.newer}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <PropertyAttributeAdoptionDialog item={item} index={index} busy={busy} />
        {!item.currentValue && intent === "keep" && !item.deprecated && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              form.setValue(`entries.${index}.intent`, "set", { shouldDirty: true });
              requestAnimationFrame(() => form.setFocus(`entries.${index}.value`));
            }}
          >
            {labels.add}
          </Button>
        )}
        {item.currentValue && intent !== "clear" && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => form.setValue(`entries.${index}.intent`, "clear", { shouldDirty: true })}
          >
            {labels.clear}
          </Button>
        )}
        {intent !== "keep" && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              form.setValue(`entries.${index}`, attributeFormEntry(item), { shouldDirty: true });
              form.clearErrors(`entries.${index}`);
            }}
          >
            {labels.undo}
          </Button>
        )}
      </div>
    </Field>
  );
}
