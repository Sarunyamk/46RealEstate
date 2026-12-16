"use client";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { Button } from "@46/ui/button";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { backOfficeTablePath, signInPath } from "@/features/identity/back-office-routes";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";
import { propertyAttributeMessages as readLabels } from "@/i18n/messages/back-office/property-attributes.th";
import type { PropertyAttributeEditorPage } from "../schemas/property-attribute-editor.schema";
import { propertyAttributesPath } from "../property-catalog-routes";
import {
  attributeFormEntry,
  propertyAttributeFormSchema,
  propertyAttributeWriteRequest,
  type PropertyAttributeFormValues,
} from "./property-attribute-form.schema";
import { PropertyAttributeEditField } from "./property-attribute-edit-field";
import { useAttributeNavigation } from "../hooks/use-attribute-navigation";
import { PropertyAttributeDiscardDialog } from "../components/property-attribute-discard-dialog";
type ErrorCode = "forbidden" | "missing" | "stale" | "invalid" | "large" | "unconfirmed";

export function PropertyAttributeForm({
  propertyId,
  data,
}: {
  propertyId: string;
  data: PropertyAttributeEditorPage;
}) {
  const form = useForm<PropertyAttributeFormValues>({
    resolver: zodResolver(propertyAttributeFormSchema(data.items)),
    defaultValues: { entries: data.items.map(attributeFormEntry) },
  });
  const entries = useWatch({ control: form.control, name: "entries" });
  const changed = entries.filter((entry) => entry.intent !== "keep").length;
  const [blocked, setBlocked] = useState(false),
    [finished, setFinished] = useState(false),
    notice = useRef<HTMLParagraphElement>(null);
  const { pending, error, submit } = useAuthAction<ErrorCode>((status) => {
    if (status === 401) {
      navigation.leave(signInPath);
      return "unconfirmed";
    }
    if ([403, 404, 409, 503].includes(status)) setBlocked(true);
    return status === 403
      ? "forbidden"
      : status === 404
        ? "missing"
        : status === 409
          ? "stale"
          : status === 413
            ? "large"
            : status === 400 || status === 415
              ? "invalid"
              : "unconfirmed";
  });
  const navigation = useAttributeNavigation(form.formState.isDirty, pending || finished);
  const path = propertyAttributesPath(propertyId),
    editPath = path + "?edit=1";
  const message = error
    ? error === "denied" || error === "rateLimited" || error === "unavailable"
      ? labels.unconfirmed
      : labels[error]
    : "";
  const uncertain = error === "unavailable" || error === "unconfirmed";
  useEffect(() => {
    if (message) notice.current?.focus();
  }, [message]);
  return (
    <>
      <FormProvider {...form}>
        <form
          id="property-attribute-form"
          noValidate
          method="post"
          action={`/api/properties/${encodeURIComponent(propertyId)}/attributes`}
          aria-busy={pending || finished}
          className="grid min-w-0 gap-5"
          onSubmit={form.handleSubmit((values) => {
            if (pending || finished || blocked || uncertain || !changed) return;
            submit(
              `/api/properties/${encodeURIComponent(propertyId)}/attributes`,
              () => {
                setFinished(true);
                navigation.leave(
                  backOfficeTablePath(path + "?updated=1", {
                    page: data.page,
                    pageSize: data.pageSize,
                  }),
                );
              },
              {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(
                  propertyAttributeWriteRequest(data.items, values, data.propertyVersion),
                ),
              },
              200,
            );
          })}
        >
          <p className="text-sm text-muted-foreground">{labels.description}</p>
          {data.items.length ? (
            <fieldset
              disabled={pending || finished}
              className="grid min-w-0 items-start gap-4 md:grid-cols-2"
            >
              <legend className="sr-only">{labels.heading}</legend>
              {data.items.map((item, index) => (
                <PropertyAttributeEditField
                  key={item.definitionId}
                  item={item}
                  index={index}
                  busy={pending || finished}
                />
              ))}
            </fieldset>
          ) : (
            <p className="rounded-xl border border-border bg-card p-6">{readLabels.empty}</p>
          )}
          <div className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
            <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
              {changed ? `${labels.changed} ${changed}` : labels.noChanges}
            </p>
            {message && (
              <p
                ref={notice}
                role="alert"
                tabIndex={-1}
                className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
              >
                {message}
              </p>
            )}
            {(blocked || uncertain) && (
              <Button
                type="button"
                variant="outline"
                className="justify-self-start"
                disabled={pending || finished}
                onClick={navigation.reload}
              >
                {labels.reload}
              </Button>
            )}
            <Button
              type="submit"
              disabled={!changed || pending || finished || blocked || uncertain}
              className="justify-self-start"
            >
              {pending || finished ? labels.saving : labels.save}
            </Button>
          </div>
        </form>
      </FormProvider>
      <BackOfficeTablePagination
        navigationLabel={readLabels.pagination}
        path={editPath}
        page={data.page}
        pageSize={data.pageSize}
        totalPages={data.totalPages}
        onNavigate={navigation.navigate}
        disabled={pending || finished}
      />
      <PropertyAttributeDiscardDialog
        open={navigation.open}
        close={navigation.close}
        discard={navigation.discard}
      />
    </>
  );
}
