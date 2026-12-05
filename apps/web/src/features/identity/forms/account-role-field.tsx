import { Field } from "@46/ui/field";
import { FieldError } from "@46/ui/field-error";
import { FieldLabel } from "@46/ui/field-label";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import type { FieldError as FormError, UseFormRegisterReturn } from "react-hook-form";
import type { BackOfficeAccountRole } from "./account-role-selection.schema";

export function AccountRoleField({
  id,
  label,
  placeholder,
  roles,
  roleLabels,
  registration,
  error,
}: {
  id: string;
  label: string;
  placeholder: string;
  roles: readonly BackOfficeAccountRole[];
  roleLabels: Record<BackOfficeAccountRole, string>;
  registration: UseFormRegisterReturn<"role">;
  error?: FormError | undefined;
}) {
  const errorId = `${id}-error`;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        className="w-full"
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...registration}
      >
        <NativeSelectOption value="" disabled>
          {placeholder}
        </NativeSelectOption>
        {roles.map((role) => (
          <NativeSelectOption key={role} value={role}>
            {roleLabels[role]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {error && <FieldError id={errorId} errors={[error]} />}
    </Field>
  );
}
