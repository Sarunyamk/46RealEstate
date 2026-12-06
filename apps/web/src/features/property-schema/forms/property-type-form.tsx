"use client";

import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { Input } from "@46/ui/input";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import type { ListPropertyTypesResponse } from "@46/api-client";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";
import { propertyTypesPath } from "../property-type-routes";
import { propertyTypeFormSchema, propertyTypeGroups } from "./property-type.schema";

const textFields = ["key", "nameTh", "nameEn"] as const;
export function PropertyTypeForm({
  initial,
  onSaved,
  onCancel,
  onBusyChange,
}: {
  initial?: ListPropertyTypesResponse["items"][number];
  onSaved?: () => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { pending, error, submit } = useAuthAction((status) => {
    if (status === 404 || status === 409) return initial ? "editConflict" : "conflict";
    if (status === 403) return "forbidden";
  });
  useEffect(() => {
    onBusyChange?.(pending);
  }, [pending, onBusyChange]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(propertyTypeFormSchema),
    defaultValues: initial
      ? { key: initial.key, nameTh: initial.nameTh, nameEn: initial.nameEn, group: initial.group }
      : { key: "", nameTh: "", nameEn: "", group: "" },
  });
  return (
    <form
      action="/api/property-types"
      method="post"
      noValidate
      aria-busy={pending}
      className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      onSubmit={handleSubmit((body) => {
        const { key, ...values } = body;
        const changes = initial
          ? Object.fromEntries(
              Object.entries(values).filter(
                ([field, value]) => value !== initial[field as keyof typeof values],
              ),
            )
          : { key, ...values };
        if (initial && Object.keys(changes).length === 0) {
          onSaved?.();
          return;
        }
        return submit(
          initial ? `/api/property-types/${encodeURIComponent(initial.id)}` : "/api/property-types",
          onSaved ?? `${propertyTypesPath}?created=1`,
          {
            method: initial ? "PATCH" : "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(changes),
          },
          initial ? 204 : 201,
        );
      })}
    >
      {textFields.map((name) => {
        const id = `property-type-${name}`;
        return (
          <Field key={name} data-invalid={errors[name] ? true : undefined}>
            <FieldLabel htmlFor={id}>{labels[name]}</FieldLabel>
            <Input
              className="min-h-11 px-3 md:text-base"
              id={id}
              readOnly={Boolean(initial && name === "key")}
              tabIndex={initial && name === "key" ? -1 : undefined}
              autoComplete="off"
              required
              aria-invalid={Boolean(errors[name])}
              aria-describedby={
                errors[name] ? `${id}-error` : name === "key" ? `${id}-hint` : undefined
              }
              {...register(name)}
            />
            {name === "key" && (
              <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                {initial ? labels.keyFixed : labels.keyHint}
              </p>
            )}
            {errors[name] && <FieldError id={`${id}-error`} errors={[errors[name]]} />}
          </Field>
        );
      })}
      <Field data-invalid={errors.group ? true : undefined}>
        <FieldLabel htmlFor="property-type-group">{labels.group}</FieldLabel>
        <NativeSelect
          id="property-type-group"
          className="w-full"
          required
          aria-invalid={Boolean(errors.group)}
          aria-describedby={errors.group ? "property-type-group-error" : undefined}
          {...register("group")}
        >
          <NativeSelectOption value="" disabled>
            {labels.chooseGroup}
          </NativeSelectOption>
          {propertyTypeGroups.map((group) => (
            <NativeSelectOption key={group} value={group}>
              {labels.groups[group]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {errors.group && <FieldError id="property-type-group-error" errors={[errors.group]} />}
      </Field>
      {error && <FieldError>{labels[error]}</FieldError>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? labels.pending : labels.submit}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
            {labels.cancel}
          </Button>
        ) : (
          <Link
            href={propertyTypesPath}
            prefetch={false}
            className="inline-flex min-h-11 items-center text-sm underline"
          >
            {labels.back}
          </Link>
        )}
      </div>
    </form>
  );
}
