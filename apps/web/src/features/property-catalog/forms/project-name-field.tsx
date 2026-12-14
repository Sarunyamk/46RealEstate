import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Input } from "@46/ui/input";
import { useFormContext } from "react-hook-form";
import type { ProjectFormValues } from "./project-form.schema";

export function ProjectNameField({
  name,
  label,
}: {
  name: keyof ProjectFormValues;
  label: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProjectFormValues>();
  const id = "project-" + name,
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
