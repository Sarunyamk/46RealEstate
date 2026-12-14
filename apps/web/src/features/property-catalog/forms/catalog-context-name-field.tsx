import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Input } from "@46/ui/input";
import { useFormContext } from "react-hook-form";
export function CatalogContextNameField({
  name,
  label,
  idPrefix,
}: {
  name: "nameTh" | "nameEn";
  label: string;
  idPrefix: "project" | "building";
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ nameTh: string; nameEn: string }>();
  const id = idPrefix + "-" + name,
    errorId = id + "-error",
    error = errors[name];
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>
        {label} <span aria-hidden="true">*</span>
      </FieldLabel>
      <Input
        id={id}
        required
        maxLength={160}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="min-h-11 bg-background md:text-base"
        {...register(name)}
      />
      {error && <FieldError id={errorId} errors={[error]} />}
    </Field>
  );
}
