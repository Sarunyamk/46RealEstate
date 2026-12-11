"use client";

import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Input } from "@46/ui/input";
import { Textarea } from "@46/ui/textarea";
import { useFormContext, type FieldPathByValue } from "react-hook-form";
import type { AttributeDefinitionFormValues } from "./attribute-definition-form.schema";

export function AttributeInputField({
  name,
  label,
  type = "text",
  hint,
  multiline = false,
  required = false,
  readOnly = false,
}: {
  name: FieldPathByValue<AttributeDefinitionFormValues, string>;
  label: string;
  type?: "text" | "number" | "date";
  hint?: string;
  multiline?: boolean;
  required?: boolean;
  readOnly?: boolean;
}) {
  const { register, getFieldState, formState } = useFormContext<AttributeDefinitionFormValues>();
  const { error } = getFieldState(name, formState);
  const id = `attribute-${name.replaceAll(".", "-")}`;
  const props = {
    id,
    required,
    readOnly,
    autoComplete: "off",
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
    ...register(name),
  };
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      {multiline ? (
        <Textarea {...props} className="min-h-24 px-3 md:text-base" />
      ) : (
        <Input {...props} type={type} className="min-h-11 px-3 md:text-base" />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-error`} errors={[error]} />}
    </Field>
  );
}
