"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { backOfficePath } from "@/features/identity/back-office-routes";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { CredentialField } from "./credential-field";
import { signInFields } from "./sign-in-fields";
import { signInSchema } from "./sign-in.schema";

export function SignInForm({ labels }: { labels: BackOfficeMessages["backOffice"] }) {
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
        submit(endpoint, backOfficePath, {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(values),
        }),
      )}
    >
      {signInFields.map(({ name, type, autoComplete }) => (
        <CredentialField
          key={name}
          id={`sign-in-${name}`}
          label={labels[name]}
          type={type}
          autoComplete={autoComplete}
          registration={register(name)}
          error={errors[name]}
        />
      ))}
      {error && <FieldError>{labels[error]}</FieldError>}
      <Button type="submit" disabled={busy}>
        {busy ? labels.pending : labels.signIn}
      </Button>
    </form>
  );
}
