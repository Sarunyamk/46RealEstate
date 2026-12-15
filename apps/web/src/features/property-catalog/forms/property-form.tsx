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
import { PropertyEditorMetadata } from "../components/property-editor-metadata";
import { propertyCatalogListPath, propertyCatalogPath } from "../property-catalog-routes";
import {
  propertySnapshotRequest,
  propertyFormSchema,
  type PropertyFormValues,
} from "./property-form.schema";
import {
  propertyFormValues,
  propertyReferenceSelections,
  type PropertyEditorData,
} from "./property-editor.schema";
import { propertyFormDefaults } from "./property-form.defaults";
import { propertyTextFields } from "./property-text-fields";
import { CatalogInputField } from "./catalog-input-field";
import { CatalogTypePicker } from "./catalog-type-picker";
import { PropertyContextFields } from "./property-context-fields";
import { PropertyEditRecovery } from "./property-edit-recovery";
import { PropertyRoomFields } from "./property-room-fields";
import type { CatalogReferencePage } from "./catalog-reference.schema";
type Props = {
  types: PropertyTypeChoicePage;
  projects: CatalogReferencePage | null;
  buildings: CatalogReferencePage | null;
  typeError?: string | undefined;
} & (
  | { initial: PropertyEditorData; propertyId: string }
  | { initial?: undefined; propertyId?: undefined }
);
export function PropertyForm({
  types,
  projects,
  buildings,
  typeError,
  initial,
  propertyId,
}: Props) {
  const router = useRouter(),
    errorNotice = useRef<HTMLParagraphElement>(null);
  const [baseline, setBaseline] = useState(initial);
  const [pickerBusy, setPickerBusy] = useState(false),
    [contextBusy, setContextBusy] = useState(false);
  const [conflict, setConflict] = useState(false),
    [pickerEpoch, setPickerEpoch] = useState(0);
  const { pending, error, submit, clearError } = useAuthAction((status) => {
    if (status === 401) router.replace(signInPath);
    if (status === 403) return "forbidden";
    if (status === 404 || status === 409) {
      if (baseline) {
        setConflict(true);
        return "editConflict";
      }
      return "staleType";
    }
  });
  const form = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: initial ? propertyFormValues(initial) : propertyFormDefaults,
  });
  useEffect(() => {
    if (error) errorNotice.current?.focus();
  }, [error]);
  const selections = baseline ? propertyReferenceSelections(baseline) : undefined;
  const endpoint =
    baseline && propertyId
      ? `/api/properties/${encodeURIComponent(propertyId)}`
      : "/api/properties";
  function resolve(record: PropertyEditorData) {
    if (!baseline || pickerBusy || contextBusy) return;
    const sameVersion = record.version === baseline.version;
    if (!sameVersion) {
      form.reset(propertyFormValues(record));
      setBaseline(record);
      setPickerEpoch((value) => value + 1);
    }
    setConflict(false);
    clearError();
    requestAnimationFrame(() => form.setFocus(sameVersion ? "propertyTypeId" : "internalName"));
  }
  return (
    <FormProvider {...form}>
      <form
        action={endpoint}
        method="post"
        noValidate
        className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        aria-busy={pending}
        onSubmit={form.handleSubmit((values) => {
          if (pickerBusy || contextBusy || conflict) return;
          const snapshot = propertySnapshotRequest(values);
          submit(
            endpoint,
            propertyCatalogListPath(baseline ? { updated: true } : { created: true }),
            {
              method: baseline ? "PUT" : "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(
                baseline ? { expectedVersion: baseline.version, snapshot } : snapshot,
              ),
            },
            baseline ? 200 : 201,
          );
        })}
      >
        {baseline ? (
          <PropertyEditorMetadata record={baseline} />
        ) : (
          <p className="rounded-lg border border-border bg-muted p-3 text-sm">{labels.codeHint}</p>
        )}
        {baseline &&
          (baseline.propertyType.archived ||
            baseline.project?.archived ||
            baseline.building?.archived) && (
            <p className="text-sm text-muted-foreground">{labels.retainedReferences}</p>
          )}
        <fieldset key={pickerEpoch} disabled={pending} className="grid gap-5">
          <CatalogInputField {...propertyTextFields[0]} />
          <CatalogTypePicker
            initial={types}
            onBusyChange={setPickerBusy}
            onReload={clearError}
            initialSelection={selections?.type}
            initialError={typeError}
          />
          <PropertyContextFields
            projects={projects}
            buildings={buildings}
            busy={contextBusy}
            onBusyChange={setContextBusy}
            onReload={clearError}
            initialSelections={selections}
          />
          {propertyTextFields.slice(1).map((field) => (
            <CatalogInputField key={field.name} {...field} />
          ))}
          <PropertyRoomFields />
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
        {conflict && baseline && propertyId && (
          <PropertyEditRecovery
            propertyId={propertyId}
            version={baseline.version}
            busy={pickerBusy || contextBusy}
            onResolve={resolve}
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || pickerBusy || contextBusy || conflict}>
            {pending ? labels.pending : baseline ? labels.saveChanges : labels.submit}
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
