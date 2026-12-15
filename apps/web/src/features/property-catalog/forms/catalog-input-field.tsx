import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Input } from "@46/ui/input";
import { useFormContext } from "react-hook-form";
import type { PropertyFormValues } from "./property-form.schema";
export function CatalogInputField({
  name,
  label,
  hint,
  required = false,
  inputMode,
}: {
  name: "internalName" | "legacyReference" | "areaSqm" | "bedrooms" | "bathrooms" | "floorLabel";
  label: string;
  hint: string;
  required?: boolean;
  inputMode?: "text" | "decimal" | "numeric";
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<PropertyFormValues>();
  const error = errors[name],
    id = `catalog-${name}`;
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
      <Input
        id={id}
        className="min-h-11 px-3 md:text-base"
        required={required}
        autoComplete="off"
        inputMode={inputMode ?? (name === "areaSqm" ? "decimal" : "text")}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        {...register(name)}
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
      {error && <FieldError id={`${id}-error`} errors={[error]} />}
    </Field>
  );
}
