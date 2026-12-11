"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { Skeleton } from "@46/ui/skeleton";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountSchemaGrantSelection } from "../forms/account-schema-grant.schema";
import { useAccountSchemaGrant } from "../hooks/use-account-schema-grant";
import { AccountActionDialog } from "./account-action-dialog";

export function AccountSchemaGrantDialog({
  userId,
  displayName,
  email,
}: {
  userId: string;
  displayName: string;
  email: string;
}) {
  const labels = backOfficeMessages.accounts.schemaGrant;
  const path = `/api/users/${encodeURIComponent(userId)}/property-schema-grant`;
  const { state, load } = useAccountSchemaGrant(path);
  const id = useId();
  const {
    control,
    register,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(accountSchemaGrantSelection),
    defaultValues: { mode: "" },
    mode: "onChange",
  });
  const mode = useWatch({ control, name: "mode" });
  const parsed = accountSchemaGrantSelection.safeParse({ mode });
  const request =
    state.status === "ready" && isValid && parsed.success
      ? {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mode: parsed.data.mode, expectedOverride: state.data.override }),
        }
      : null;
  function reload() {
    reset();
    void load();
  }
  return (
    <AccountActionDialog
      displayName={displayName}
      requestPath={path}
      request={request}
      labels={labels}
      onOpen={reload}
      onConflict={reload}
      destructive={mode === "DENY"}
    >
      <p className="mb-3 text-sm wrap-anywhere text-muted-foreground">
        {state.status === "ready" ? state.data.email : email}
      </p>
      <div className="min-h-64">
        {state.status === "loading" && (
          <div role="status" aria-live="polite" className="grid gap-3 py-2">
            <span className="text-sm text-muted-foreground">{labels.loading}</span>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-11 w-full" />
          </div>
        )}
        {state.status === "error" && (
          <div className="grid gap-2">
            <p role="alert" className="text-sm text-destructive">
              {state.forbidden ? labels.forbidden : labels.unavailable}
            </p>
            <Button variant="outline" type="button" onClick={reload}>
              {labels.retry}
            </Button>
          </div>
        )}
        {state.status === "ready" && (
          <div className="grid gap-4">
            <dl className="grid gap-2 rounded-lg border border-border bg-muted p-3 text-sm">
              <div>
                <dt className="text-muted-foreground">{labels.current}</dt>
                <dd className="font-medium">{labels.modes[state.data.override]}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{labels.roleDefault}</dt>
                <dd>{state.data.roleDefault ? labels.allowed : labels.denied}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{labels.effective}</dt>
                <dd className="font-medium">
                  {state.data.effective ? labels.allowed : labels.denied}
                </dd>
              </div>
            </dl>
            {state.data.status !== "ACTIVE" && (
              <p className="text-sm text-muted-foreground">{labels.inactive}</p>
            )}
            <Field data-invalid={errors.mode ? true : undefined}>
              <FieldLabel htmlFor={id}>{labels.selection}</FieldLabel>
              <NativeSelect
                id={id}
                className="w-full"
                required
                aria-invalid={Boolean(errors.mode)}
                aria-describedby={errors.mode ? `${id}-error` : undefined}
                {...register("mode")}
              >
                <NativeSelectOption value="" disabled>
                  {labels.placeholder}
                </NativeSelectOption>
                {(["DEFAULT", "DENY"] as const).map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {labels.modes[option]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {errors.mode && <FieldError id={`${id}-error`} errors={[errors.mode]} />}
            </Field>
          </div>
        )}
      </div>
    </AccountActionDialog>
  );
}
