"use client";

import { Button } from "@46/ui/button";
import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { signInPath } from "@/features/identity/back-office-routes";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { attributeDefinitionsPath } from "../attribute-definition-routes";
import {
  attributeDefinitionFormSchema,
  attributeFormDefaults,
  type AttributeDefinitionFormValues,
} from "./attribute-definition-form.schema";
import type { PropertyTypeChoicePage } from "./property-type-choice.schema";
import {
  toAttributeDefinitionRequest,
  toAttributeDefinitionUpdate,
} from "./attribute-definition-request";
import { attributeDefinitionInitialValues } from "./attribute-definition-initial-values";
import { AttributeGeneralFields } from "./attribute-general-fields";
import { AttributeValidationFields } from "./attribute-validation-fields";
import { AttributeTypePicker } from "./attribute-type-picker";

export function AttributeDefinitionForm({
  types,
  initial: initialRecord,
  onSaved,
  onCancel,
  onBusyChange,
}: {
  types: PropertyTypeChoicePage;
  initial?: ListAttributeDefinitionsResponse["items"][number];
  onSaved?: () => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  // Keep values and expectedVersion from the same opening, even if the parent refreshes.
  const [initial] = useState(initialRecord);
  const { pending, error, submit } = useAuthAction((status) => {
    if (status === 400) return "invalidData";
    if (status === 403) return "forbidden";
    if (status === 409) return initial ? "stale" : "conflict";
    if (status === 404) return "missing";
    if (status === 413) return "tooLarge";
  });
  const form = useForm<AttributeDefinitionFormValues>({
    resolver: zodResolver(attributeDefinitionFormSchema),
    defaultValues: initial ? attributeDefinitionInitialValues(initial) : attributeFormDefaults,
    disabled: pending,
  });
  const feedback = useRef<HTMLParagraphElement>(null);
  const { setError, setFocus } = form;
  useEffect(() => {
    if (!initial) return;
    const frame = requestAnimationFrame(() => setFocus("labelTh"));
    return () => cancelAnimationFrame(frame);
  }, [initial, setFocus]);
  useEffect(() => {
    onBusyChange?.(pending);
  }, [pending, onBusyChange]);
  useEffect(() => {
    if (error === "conflict") {
      setError("key", { type: "server", message: labels.conflict });
      // RHF re-enables controlled inputs after the pending render has committed.
      const frame = requestAnimationFrame(() => setFocus("key"));
      return () => cancelAnimationFrame(frame);
    } else if (error) feedback.current?.focus();
  }, [error, setError, setFocus]);
  return (
    <FormProvider {...form}>
      <form
        className="min-w-0"
        action="/api/attribute-definitions"
        method="post"
        noValidate
        aria-busy={pending}
        onSubmit={form.handleSubmit((value) =>
          submit(
            initial ? `/api/attribute-definitions/${initial.id}` : "/api/attribute-definitions",
            onSaved ?? `${attributeDefinitionsPath}?created=1`,
            {
              method: initial ? "PUT" : "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(
                initial
                  ? toAttributeDefinitionUpdate(value, initial)
                  : toAttributeDefinitionRequest(value),
              ),
            },
            initial ? 200 : 201,
          ),
        )}
      >
        <fieldset disabled={pending} className="grid grid-cols-1 min-w-0 gap-6">
          <AttributeGeneralFields editing={Boolean(initial)} />
          <AttributeValidationFields />
          <AttributeTypePicker initial={types} assigned={initial?.propertyTypes} />
          {error && (
            <p
              ref={feedback}
              role="alert"
              tabIndex={-1}
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive focus-visible:outline-2 focus-visible:outline-ring"
            >
              {labels[error]}
              {error === "denied" && (
                <>
                  {" "}
                  <Link href={signInPath} className="underline">
                    {labels.denied}
                  </Link>
                </>
              )}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={pending}>
              {pending ? labels.pending : initial ? labels.saveChanges : labels.submit}
            </Button>
            {onCancel ? (
              <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
                {labels.cancel}
              </Button>
            ) : (
              <Link
                href={attributeDefinitionsPath}
                prefetch={false}
                className="inline-flex min-h-11 items-center text-sm underline"
              >
                {labels.back}
              </Link>
            )}
          </div>
        </fieldset>
      </form>
    </FormProvider>
  );
}
