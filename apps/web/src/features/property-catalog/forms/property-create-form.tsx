"use client";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@46/ui/button";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { signInPath } from "@/features/identity/back-office-routes";
import type { PropertyTypeChoicePage } from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogListPath, propertyCatalogPath } from "../property-catalog-routes";
import { propertyCreateRequest, propertyFormSchema } from "./property-form.schema";
import { CatalogInputField } from "./catalog-input-field";
import { CatalogTypePicker } from "./catalog-type-picker";
import { PropertyContextFields } from "./property-context-fields";
import type { CatalogReferencePage } from "./catalog-reference.schema";
const textFields = [
  {
    name: "internalName",
    label: labels.internalName,
    hint: labels.internalNameHint,
    required: true,
  },
  { name: "areaSqm", label: labels.area, hint: labels.areaHint },
  { name: "legacyReference", label: labels.legacy, hint: labels.legacyHint },
] as const;
export function PropertyCreateForm({
  types,
  projects,
  buildings,
}: {
  types: PropertyTypeChoicePage;
  projects: CatalogReferencePage | null;
  buildings: CatalogReferencePage | null;
}) {
  const router = useRouter(),
    errorNotice = useRef<HTMLParagraphElement>(null);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [contextBusy, setContextBusy] = useState(false);
  const { pending, error, submit, clearError } = useAuthAction((status) => {
    if (status === 401) router.replace(signInPath);
    if (status === 403) return "forbidden";
    if (status === 404 || status === 409) return "staleType";
  });
  const form = useForm({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: {
      internalName: "",
      propertyTypeId: "",
      legacyReference: "",
      areaSqm: "",
      contextMode: "standalone" as const,
      directProjectId: "",
      buildingId: "",
    },
  });
  useEffect(() => {
    if (error) errorNotice.current?.focus();
  }, [error]);
  return (
    <FormProvider {...form}>
      <form
        action="/api/properties"
        method="post"
        noValidate
        className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        aria-busy={pending}
        onSubmit={form.handleSubmit((values) =>
          pickerBusy || contextBusy
            ? undefined
            : submit(
                "/api/properties",
                propertyCatalogListPath({ created: true }),
                {
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(propertyCreateRequest(values)),
                },
                201,
              ),
        )}
      >
        <p className="rounded-lg border border-border bg-muted p-3 text-sm">{labels.codeHint}</p>
        <fieldset disabled={pending} className="grid gap-5">
          <CatalogInputField {...textFields[0]} />
          <CatalogTypePicker initial={types} onBusyChange={setPickerBusy} onReload={clearError} />
          <PropertyContextFields
            projects={projects}
            buildings={buildings}
            busy={contextBusy}
            onBusyChange={setContextBusy}
            onReload={clearError}
          />
          {textFields.slice(1).map((field) => (
            <CatalogInputField key={field.name} {...field} />
          ))}
        </fieldset>
        {error && (
          <p
            ref={errorNotice}
            role="alert"
            tabIndex={-1}
            className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
          >
            {error === "unavailable" ? labels.saveUnconfirmed : labels[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || pickerBusy || contextBusy}>
            {pending ? labels.pending : labels.submit}
          </Button>
          {pending ? (
            <span className="text-sm text-muted-foreground">{labels.back}</span>
          ) : (
            <Link
              href={propertyCatalogPath}
              prefetch={false}
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              {labels.back}
            </Link>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
