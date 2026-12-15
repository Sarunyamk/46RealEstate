"use client";
import { useState, useTransition, useRef, useEffect } from "react";
import type { FieldError as FormError } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { Skeleton } from "@46/ui/skeleton";
import { signInPath } from "@/features/identity/back-office-routes";
import type { CatalogReferencePage, CatalogReferenceSelection } from "./catalog-reference.schema";

export function CatalogReferencePicker({
  initial,
  field,
  error: fieldError,
  id,
  required = false,
  labels,
  loadPage,
  onBusyChange,
  onReload,
  initialError,
  initialSelection,
}: {
  initial: CatalogReferencePage;
  initialError?: string | undefined;
  initialSelection?: CatalogReferenceSelection | undefined;
  field: {
    name: string;
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    ref: (element: HTMLSelectElement | null) => void;
  };
  error?: FormError | undefined;
  id: string;
  required?: boolean;
  labels: {
    title: string;
    emptyOption: string;
    loading: string;
    page: string;
    previous: string;
    next: string;
    retry: string;
    empty: string;
    forbidden: string;
    unavailable: string;
    hint?: string;
    selected?: string;
  };
  loadPage: (
    page: number,
  ) => Promise<
    | { status: "ok"; data: CatalogReferencePage }
    | { status: "signed-out" | "forbidden" | "unavailable" }
  >;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
}) {
  const [page, setPage] = useState(initial),
    [selectedName, setSelectedName] = useState(initialSelection?.label ?? ""),
    [error, setError] = useState(initialError ?? "");
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false),
    notice = useRef<HTMLParagraphElement>(null),
    errorNotice = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  useEffect(() => {
    onBusyChange(pending);
  }, [pending, onBusyChange]);
  useEffect(() => {
    if (error) errorNotice.current?.focus();
  }, [error]);
  function load(target: number) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    startTransition(async () => {
      try {
        let current = target;
        for (let attempt = 0; attempt < 2; attempt++) {
          const result = await loadPage(current);
          if (result.status === "signed-out") {
            router.replace(signInPath);
            return;
          }
          if (result.status !== "ok") {
            setError(result.status === "forbidden" ? labels.forbidden : labels.unavailable);
            return;
          }
          if (result.data.page > Math.max(1, result.data.totalPages)) {
            current = Math.max(1, result.data.totalPages);
            continue;
          }
          setPage(result.data);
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
  const selectedLabel = page.items.find((item) => item.id === field.value)?.label ?? selectedName;
  const errorId = id + "-error",
    hintId = id + "-hint",
    selectedId = id + "-selected";
  return (
    <Field data-invalid={Boolean(fieldError)} aria-busy={pending}>
      <FieldLabel htmlFor={id}>
        {labels.title}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      <NativeSelect
        id={id}
        className="w-full"
        required={required}
        disabled={pending}
        {...field}
        aria-invalid={Boolean(fieldError)}
        aria-describedby={
          [
            fieldError ? errorId : null,
            labels.hint ? hintId : null,
            labels.selected && field.value ? selectedId : null,
          ]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onChange={(event) => {
          field.onChange(event.target.value);
          const item = page.items.find((item) => item.id === event.target.value);
          setSelectedName(item?.label ?? "");
        }}
      >
        <NativeSelectOption value="" disabled={required}>
          {labels.emptyOption}
        </NativeSelectOption>
        {selectedOutside && (
          <NativeSelectOption value={field.value}>{selectedName}</NativeSelectOption>
        )}
        {page.items.map((item) => (
          <NativeSelectOption key={item.id} value={item.id}>
            {item.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {labels.hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {labels.hint}
        </p>
      )}
      {labels.selected && field.value && (
        <p
          id={selectedId}
          aria-live="polite"
          className="rounded-md bg-muted p-3 text-sm wrap-anywhere"
        >
          <span className="block font-medium">{labels.selected}</span>
          {selectedLabel}
        </p>
      )}
      {fieldError && <FieldError id={errorId} errors={[fieldError]} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          ref={notice}
          role="status"
          tabIndex={-1}
          className="text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {pending
            ? labels.loading
            : `${labels.page} ${page.page} / ${Math.max(1, page.totalPages)}`}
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
        <p
          ref={errorNotice}
          tabIndex={-1}
          role="alert"
          className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
        >
          {error}
        </p>
      )}
      {!pending && !error && page.items.length === 0 && (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      )}
    </Field>
  );
}
