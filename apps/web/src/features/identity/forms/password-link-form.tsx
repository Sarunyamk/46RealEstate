"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { useAuthAction } from "../hooks/use-auth-action";
import { CredentialField } from "./credential-field";
import { passwordLinkFormSchema } from "./password-link.schema";

const fieldNames = ["password", "confirmation"] as const;

function observeFragment(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function readPasswordLinkToken() {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

export function PasswordLinkForm({
  labels,
  endpoint,
  successPath,
  fieldPrefix,
}: {
  labels: BackOfficeMessages["invitation"];
  endpoint: string;
  successPath: string;
  fieldPrefix: string;
}) {
  const token = useSyncExternalStore(observeFragment, readPasswordLinkToken, () => null);
  const { pending, error, submit } = useAuthAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(passwordLinkFormSchema(labels)),
    defaultValues: { password: "", confirmation: "" },
  });

  if (token === null) return null;
  if (!token)
    return (
      <p className="mt-5 text-sm text-muted-foreground" role="status">
        {labels.missing}
      </p>
    );

  const busy = pending || isSubmitting;
  return (
    <form
      method="post"
      action={endpoint}
      className="mt-6 grid gap-4"
      noValidate
      aria-busy={busy}
      onSubmit={handleSubmit(({ password }) =>
        submit(endpoint, successPath, {
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token, password }),
        }),
      )}
    >
      {fieldNames.map((name) => (
        <CredentialField
          key={name}
          id={`${fieldPrefix}-${name}`}
          label={labels[name]}
          type="password"
          autoComplete="new-password"
          registration={register(name)}
          error={errors[name]}
          hint={name === "password" ? labels.passwordHint : undefined}
        />
      ))}
      {error && <FieldError>{labels[error]}</FieldError>}
      <Button type="submit" disabled={busy}>
        {busy ? labels.pending : labels.submit}
      </Button>
    </form>
  );
}
