"use client";
import { useController, type UseFormReturn } from "react-hook-form";
import { Input } from "@46/ui/input";
import { Textarea } from "@46/ui/textarea";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";
import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import type { PropertyAttributeFormValues } from "./property-attribute-form.schema";
import { PropertyAttributeMultiInput } from "./property-attribute-multi-input";

export function PropertyAttributeInput({
  item,
  index,
  id,
  disabled,
  invalid,
  form,
}: {
  item: PropertyAttributeEditorItem;
  index: number;
  id: string;
  disabled: boolean;
  invalid: boolean;
  form: UseFormReturn<PropertyAttributeFormValues>;
}) {
  const { field } = useController({ name: `entries.${index}.value`, control: form.control });
  const definition = item.definitionVersion;
  function change(value: string | string[]) {
    field.onChange(value);
    if (form.getValues(`entries.${index}.intent`) !== "adopt")
      form.setValue(`entries.${index}.intent`, "set", { shouldDirty: true });
  }
  const common = {
    id,
    disabled,
    "aria-invalid": invalid,
    "aria-describedby": invalid ? id + "-error" : undefined,
    "aria-labelledby": id + "-label",
    onBlur: field.onBlur,
  };
  if (definition.dataType === "MULTI_SELECT")
    return (
      <PropertyAttributeMultiInput
        id={id}
        options={definition.options}
        value={Array.isArray(field.value) ? field.value : []}
        onChange={change}
        disabled={disabled}
        invalid={invalid}
        inputRef={field.ref}
      />
    );
  const scalar = {
    ...common,
    name: field.name,
    ref: field.ref,
    value: typeof field.value === "string" ? field.value : "",
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => change(event.target.value),
  };
  if (definition.dataType === "BOOLEAN" || definition.dataType === "SINGLE_SELECT")
    return (
      <NativeSelect {...scalar}>
        <NativeSelectOption value="">{labels.choose}</NativeSelectOption>
        {(definition.dataType === "BOOLEAN"
          ? [
              { key: "true", labelTh: labels.yes },
              { key: "false", labelTh: labels.no },
            ]
          : definition.options
        ).map((option) => (
          <NativeSelectOption key={option.key} value={option.key}>
            {option.labelTh}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  if (definition.dataType === "TEXT" && definition.multiline)
    return <Textarea {...scalar} rows={4} />;
  return (
    <Input
      {...scalar}
      className="min-h-11"
      type={definition.dataType === "DATE" ? "date" : "text"}
      inputMode={definition.dataType === "NUMBER" ? "decimal" : undefined}
    />
  );
}
