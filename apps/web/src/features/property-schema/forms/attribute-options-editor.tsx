"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { useFieldArray, useFormContext } from "react-hook-form";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import {
  emptyAttributeOption,
  type AttributeDefinitionFormValues,
} from "./attribute-definition-form.schema";
import { AttributeInputField } from "./attribute-input-field";

export function AttributeOptionsEditor() {
  const {
    control,
    formState: { errors },
  } = useFormContext<AttributeDefinitionFormValues>();
  const { fields, append, remove, move } = useFieldArray({ control, name: "options" });
  return (
    <section className="grid grid-cols-1 gap-4">
      <div>
        <h3 className="font-semibold">{labels.options}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{labels.optionsHint}</p>
      </div>
      {fields.map((field, index) => (
        <div
          key={field.id}
          className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-muted/30 p-4"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <AttributeInputField name={`options.${index}.key`} label={labels.optionKey} required />
            <AttributeInputField
              name={`options.${index}.labelTh`}
              label={labels.labelTh}
              required
            />
            <AttributeInputField
              name={`options.${index}.labelEn`}
              label={labels.labelEn}
              required
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={index === 0}
              onClick={() => move(index, index - 1)}
              aria-label={`${labels.moveUp} ${index + 1}`}
            >
              {labels.moveUp}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={index === fields.length - 1}
              onClick={() => move(index, index + 1)}
              aria-label={`${labels.moveDown} ${index + 1}`}
            >
              {labels.moveDown}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => remove(index)}
              aria-label={`${labels.removeOption} ${index + 1}`}
            >
              {labels.removeOption}
            </Button>
          </div>
        </div>
      ))}
      {errors.options?.message && <FieldError>{errors.options.message}</FieldError>}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        disabled={fields.length >= 50}
        onClick={() => append(emptyAttributeOption())}
      >
        {labels.addOption}
      </Button>
    </section>
  );
}
