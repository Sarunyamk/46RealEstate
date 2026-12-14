"use client";
import { useState, useTransition, useRef, useEffect } from "react";
import { useController, useFormContext } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { Skeleton } from "@46/ui/skeleton";
import { signInPath } from "@/features/identity/back-office-routes";
import {
  propertyTypeChoicePageSchema,
  PROPERTY_TYPE_PICKER_PAGE_SIZE,
  type PropertyTypeChoicePage,
} from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import type { PropertyFormValues } from "./property-form.schema";
export function CatalogTypePicker({
  initial,
  onBusyChange,
  onReload,
}: {
  initial: PropertyTypeChoicePage;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
}) {
  const { control } = useFormContext<PropertyFormValues>();
  const { field, fieldState } = useController({ control, name: "propertyTypeId" });
  const [page, setPage] = useState(initial),
    [selectedName, setSelectedName] = useState(""),
    [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  const router = useRouter();
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    onBusyChange(pending);
  }, [pending, onBusyChange]);
  function load(target: number) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    startTransition(async () => {
      try {
        let current = target;
        for (let attempt = 0; attempt < 2; attempt++) {
          const response = await fetch(
            `/api/properties/type-choices?page=${current}&pageSize=${PROPERTY_TYPE_PICKER_PAGE_SIZE}`,
            { cache: "no-store", signal: AbortSignal.timeout(8000) },
          );
          if (response.status === 401) {
            router.replace(signInPath);
            return;
          }
          if (!response.ok) {
            setError(response.status === 403 ? labels.forbidden : labels.unavailable);
            return;
          }
          const parsed = propertyTypeChoicePageSchema.safeParse(await response.json());
          if (!parsed.success) {
            setError(labels.unavailable);
            return;
          }
          if (parsed.data.page > Math.max(1, parsed.data.totalPages)) {
            current = Math.max(1, parsed.data.totalPages);
            continue;
          }
          setPage(parsed.data);
          requestAnimationFrame(() => notice.current?.focus());
          return;
        }
        setError(labels.unavailable);
      } catch {
        setError(labels.unavailable);
      } finally {
        inFlight.current = false;
      }
    });
  }
  const selectedOutside = field.value && !page.items.some((item) => item.id === field.value);
  return (
    <Field data-invalid={fieldState.error ? true : undefined} aria-busy={pending}>
      <FieldLabel htmlFor="catalog-propertyTypeId">
        {labels.type}
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      </FieldLabel>
      <NativeSelect
        id="catalog-propertyTypeId"
        className="w-full"
        required
        disabled={pending}
        {...field}
        aria-invalid={Boolean(fieldState.error)}
        aria-describedby={fieldState.error ? "catalog-type-error" : undefined}
        onChange={(event) => {
          field.onChange(event);
          const item = page.items.find((item) => item.id === event.target.value);
          if (item) setSelectedName(item.nameTh);
        }}
      >
        <NativeSelectOption value="" disabled>
          {labels.chooseType}
        </NativeSelectOption>
        {selectedOutside && (
          <NativeSelectOption value={field.value}>{selectedName}</NativeSelectOption>
        )}
        {page.items.map((item) => (
          <NativeSelectOption key={item.id} value={item.id}>
            {item.nameTh}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {fieldState.error && <FieldError id="catalog-type-error" errors={[fieldState.error]} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          ref={notice}
          role="status"
          tabIndex={-1}
          className="text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {pending
            ? labels.loadingTypes
            : `${labels.typePage} ${page.page} / ${Math.max(1, page.totalPages)}`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending || page.page <= 1}
            onClick={() => load(page.page - 1)}
          >
            {labels.previous}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending || page.page >= page.totalPages}
            onClick={() => load(page.page + 1)}
          >
            {labels.next}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              onReload();
              field.onChange("");
              setSelectedName("");
              load(1);
            }}
          >
            {labels.retry}
          </Button>
        </div>
      </div>
      {pending && <Skeleton className="h-1 w-full" />}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {page.items.length === 0 && <p className="text-sm text-muted-foreground">{labels.noTypes}</p>}
    </Field>
  );
}
