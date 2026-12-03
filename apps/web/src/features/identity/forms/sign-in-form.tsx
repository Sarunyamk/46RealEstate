"use client";

import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldError } from "@46/ui/field-error";
import { FieldLabel } from "@46/ui/field-label";
import { Input } from "@46/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { backOfficePath } from "@/features/identity/back-office-routes";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import type { Locale } from "@/i18n/locales";
import type { MessageCatalog } from "@/i18n/message-catalog";
import { signInFields } from "./sign-in-fields";
import { signInSchema } from "./sign-in.schema";

export function SignInForm({
  locale,
  labels,
}: {
  locale: Locale;
  labels: MessageCatalog["backOffice"];
}) {
  const { pending, error, submit } = useAuthAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signInSchema(labels)),
    defaultValues: { email: "", password: "" },
  });
  const busy = pending || isSubmitting;
  const endpoint = "/api/auth/login";

  return (
    <form
      method="post"
      action={endpoint}
      className="mt-6 grid gap-4"
      noValidate
      aria-busy={busy}
      onSubmit={handleSubmit((values) =>
        submit(endpoint, backOfficePath(locale), {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(values),
        }),
      )}
    >
      {signInFields.map(({ name, type, autoComplete }) => {
        const inputId = `sign-in-${name}`;
        const errorId = `${inputId}-error`;
        const fieldError = errors[name];

        return (
          <Field key={name} data-invalid={fieldError ? true : undefined}>
            <FieldLabel htmlFor={inputId}>{labels[name]}</FieldLabel>
            <Input
              className="min-h-11 bg-background px-3 md:text-base motion-reduce:transition-none"
              id={inputId}
              type={type}
              autoComplete={autoComplete}
              required
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? errorId : undefined}
              {...register(name)}
            />
            {fieldError && <FieldError id={errorId} errors={[fieldError]} />}
          </Field>
        );
      })}
      {error && <FieldError>{labels[error]}</FieldError>}
      <Button type="submit" disabled={busy}>
        {busy ? labels.pending : labels.signIn}
      </Button>
    </form>
  );
}
