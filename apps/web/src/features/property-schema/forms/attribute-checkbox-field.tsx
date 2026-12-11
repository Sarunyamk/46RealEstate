"use client";

import { Checkbox } from "@46/ui/checkbox";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { Controller, useFormContext } from "react-hook-form";
import type { AttributeDefinitionFormValues } from "./attribute-definition-form.schema";

export function AttributeCheckboxField({
  name,
  label,
  onValueChange,
}: {
  name:
    | "multiline"
    | "isRequired"
    | "isPublic"
    | "isFilterable"
    | "isSearchable"
    | "isComparable"
    | "validation.integer";
  label: string;
  onValueChange?: (checked: boolean) => void;
}) {
  const { control } = useFormContext<AttributeDefinitionFormValues>();
  const id = `attribute-${name.replaceAll(".", "-")}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal" className="gap-3">
          <Checkbox
            nativeButton
            render={<button type="button" />}
            id={id}
            ref={field.ref}
            name={field.name}
            checked={field.value}
            disabled={field.disabled}
            onBlur={field.onBlur}
            onCheckedChange={(checked) => {
              field.onChange(checked);
              onValueChange?.(checked);
            }}
          />
          <FieldLabel
            htmlFor={id}
            className="min-h-11 min-w-0 cursor-pointer items-center wrap-anywhere"
          >
            {label}
          </FieldLabel>
        </Field>
      )}
    />
  );
}
