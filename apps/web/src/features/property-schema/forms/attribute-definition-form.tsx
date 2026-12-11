"use client";

import { Button } from "@46/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import Link from "next/link";
import { useEffect, useRef } from "react";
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
import { toAttributeDefinitionRequest } from "./attribute-definition-request";
import { AttributeGeneralFields } from "./attribute-general-fields";
import { AttributeValidationFields } from "./attribute-validation-fields";
import { AttributeTypePicker } from "./attribute-type-picker";

export function AttributeDefinitionForm({ types }: { types: PropertyTypeChoicePage }) {
  const { pending, error, submit } = useAuthAction((status) => {
    if (status === 400) return "invalidData";
    if (status === 403) return "forbidden";
    if (status === 409) return "conflict";
    if (status === 413) return "tooLarge";
  });
  const form = useForm<AttributeDefinitionFormValues>({
    resolver: zodResolver(attributeDefinitionFormSchema),
    defaultValues: attributeFormDefaults,
    disabled: pending,
  });
  const feedback = useRef<HTMLParagraphElement>(null);
  const { setError, setFocus } = form;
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
        action="/api/attribute-definitions"
        method="post"
        noValidate
        aria-busy={pending}
        onSubmit={form.handleSubmit((value) =>
          submit(
            "/api/attribute-definitions",
            `${attributeDefinitionsPath}?created=1`,
            {
              headers: { "content-type": "application/json" },
              body: JSON.stringify(toAttributeDefinitionRequest(value)),
            },
            201,
          ),
        )}
      >
        <fieldset disabled={pending} className="grid min-w-0 gap-6">
          <AttributeGeneralFields />
          <AttributeValidationFields />
          <AttributeTypePicker initial={types} />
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
              {pending ? labels.pending : labels.submit}
            </Button>
            <Link
              href={attributeDefinitionsPath}
              prefetch={false}
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              {labels.back}
            </Link>
          </div>
        </fieldset>
      </form>
    </FormProvider>
  );
}
