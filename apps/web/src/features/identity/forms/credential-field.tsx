import { Field } from "@46/ui/field";
import { FieldError } from "@46/ui/field-error";
import { FieldLabel } from "@46/ui/field-label";
import { Input } from "@46/ui/input";
import type { FieldError as FormFieldError, UseFormRegisterReturn } from "react-hook-form";

export function CredentialField({
  id,
  label,
  type,
  autoComplete,
  registration,
  error,
  hint,
}: {
  id: string;
  label: string;
  type: "email" | "password" | "text";
  autoComplete: string;
  registration: UseFormRegisterReturn;
  error?: FormFieldError | undefined;
  hint?: string | undefined;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        className="min-h-11 bg-background px-3 md:text-base motion-reduce:transition-none"
        id={id}
        type={type}
        autoComplete={autoComplete}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        {...registration}
      />
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={errorId} errors={[error]} />}
    </Field>
  );
}
