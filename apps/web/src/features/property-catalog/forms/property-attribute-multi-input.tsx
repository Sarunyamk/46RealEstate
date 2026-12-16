"use client";
import { Checkbox } from "@46/ui/checkbox";
import { FieldLabel } from "@46/ui/field-label";
import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
export function PropertyAttributeMultiInput({
  id,
  options,
  value,
  onChange,
  disabled,
  invalid,
  inputRef,
}: {
  id: string;
  options: PropertyAttributeEditorItem["definitionVersion"]["options"];
  value: string[];
  onChange: (value: string[]) => void;
  disabled: boolean;
  invalid: boolean;
  inputRef: (element: HTMLElement | null) => void;
}) {
  return (
    <div
      className="grid gap-2"
      role="group"
      aria-labelledby={id + "-label"}
      aria-describedby={invalid ? id + "-error" : undefined}
    >
      {options.map((option, index) => (
        <FieldLabel
          key={option.key}
          htmlFor={id + "-" + option.key}
          className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 py-2"
        >
          <Checkbox
            ref={index === 0 ? inputRef : undefined}
            id={id + "-" + option.key}
            checked={value.includes(option.key)}
            disabled={disabled}
            aria-invalid={invalid}
            onCheckedChange={(checked) =>
              onChange(checked ? [...value, option.key] : value.filter((key) => key !== option.key))
            }
          />
          <span className="wrap-anywhere">{option.labelTh}</span>
        </FieldLabel>
      ))}
    </div>
  );
}
