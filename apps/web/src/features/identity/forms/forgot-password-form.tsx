"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { useAuthAction } from "../hooks/use-auth-action";
import { CredentialField } from "./credential-field";
import { forgotPasswordSchema } from "./forgot-password.schema";

const endpoint = "/api/auth/password-reset/request";

export function ForgotPasswordForm({
  emailLabel,
  invalidEmail,
  labels,
}: {
  emailLabel: string;
  invalidEmail: string;
  labels: BackOfficeMessages["forgotPassword"];
}) {
  const [accepted, setAccepted] = useState(false);
  const { pending, error, submit } = useAuthAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema(invalidEmail)),
    defaultValues: { email: "" },
  });
  const busy = pending || isSubmitting;

  return (
    <form
      method="post"
      action={endpoint}
      noValidate
      aria-busy={busy}
      className="mt-6 grid gap-4"
      onSubmit={handleSubmit((body) => {
        setAccepted(false);
        submit(
          endpoint,
          () => setAccepted(true),
          {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          },
          202,
        );
      })}
    >
      <CredentialField
        id="forgot-password-email"
        label={emailLabel}
        type="email"
        autoComplete="username"
        registration={register("email")}
        error={errors.email}
      />
      {error && <FieldError>{labels[error]}</FieldError>}
      <p
        className={accepted ? "rounded-md bg-success/10 p-3 text-sm text-success" : "sr-only"}
        role="status"
      >
        {accepted ? labels.accepted : ""}
      </p>
      <Button type="submit" disabled={busy}>
        {busy ? labels.pending : labels.submit}
      </Button>
    </form>
  );
}
