"use client";

import { Checkbox } from "@46/ui/checkbox";
import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { Button } from "@46/ui/button";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { useEffect, useRef, useState, useTransition } from "react";
import { useController, useFormContext } from "react-hook-form";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { type AttributeDefinitionFormValues } from "./attribute-definition-form.schema";
import {
  propertyTypeChoicePageSchema,
  PROPERTY_TYPE_PICKER_PAGE_SIZE,
  type PropertyTypeChoicePage,
} from "./property-type-choice.schema";

export function AttributeTypePicker({
  initial,
  assigned = [],
}: {
  initial: PropertyTypeChoicePage;
  assigned?: ListAttributeDefinitionsResponse["items"][number]["propertyTypes"];
}) {
  const { control } = useFormContext<AttributeDefinitionFormValues>();
  const { field, fieldState } = useController({ control, name: "propertyTypeIds" });
  const [page, setPage] = useState(initial);
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries([
      ...initial.items.map((item) => [item.id, item.nameTh]),
      ...assigned.map((item) => [
        item.id,
        `${item.nameTh}${item.archived ? ` (${labels.archivedType})` : ""}`,
      ]),
    ]),
  );
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const notice = useRef<HTMLParagraphElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else notice.current?.focus();
  }, [page]);
  function load(target: number) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      try {
        let targetPage = target;
        for (let attempt = 0; attempt < 2; attempt++) {
          const response = await fetch(
            `/api/property-types?page=${targetPage}&pageSize=${PROPERTY_TYPE_PICKER_PAGE_SIZE}`,
            {
              cache: "no-store",
              signal: AbortSignal.timeout(8000),
            },
          );
          if (!response.ok) {
            setError(
              response.status === 403
                ? labels.forbidden
                : response.status === 401
                  ? labels.denied
                  : labels.unavailable,
            );
            return;
          }
          const parsed = propertyTypeChoicePageSchema.safeParse(await response.json());
          if (!parsed.success) {
            setError(labels.unavailable);
            return;
          }
          if (parsed.data.page > Math.max(1, parsed.data.totalPages)) {
            targetPage = Math.max(1, parsed.data.totalPages);
            continue;
          }
          setPage(parsed.data);
          setNames((previous) => ({
            ...previous,
            ...Object.fromEntries(parsed.data.items.map((item) => [item.id, item.nameTh])),
          }));
          return;
        }
        setError(labels.unavailable);
      } catch {
        setError(labels.unavailable);
      }
    });
  }
  return (
    <section
      className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-5 sm:p-6"
      aria-labelledby="attribute-types-heading"
      aria-busy={pending}
    >
      <div>
        <h2 id="attribute-types-heading" className="text-xl font-semibold">
          {labels.chooseTypes}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{labels.chooseTypesHint}</p>
      </div>
      <p>
        {labels.selected} {field.value.length} / 50
      </p>
      {assigned.some((item) => item.archived) && (
        <p className="text-sm text-muted-foreground">{labels.archivedTypeHint}</p>
      )}
      {!page.items.length && (
        <p className="text-sm text-muted-foreground">{labels.noActiveTypes}</p>
      )}
      {field.value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {field.value.map((id) => (
            <Button
              key={id}
              type="button"
              variant="outline"
              className="max-w-full"
              disabled={field.disabled || pending}
              onClick={() => field.onChange(field.value.filter((value) => value !== id))}
              aria-label={`${labels.removeSelection} ${names[id] ?? labels.typeUnit}`}
            >
              <span className="min-w-0 max-w-52 truncate">{names[id] ?? labels.typeUnit}</span>
              <span aria-hidden="true">×</span>
            </Button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {page.items.map((item, index) => (
          <div
            key={item.id}
            className="flex min-w-0 items-start gap-3 rounded-lg border border-border px-3 py-2"
          >
            <Checkbox
              nativeButton
              render={<button type="button" />}
              id={`attribute-type-${item.id}`}
              className="mt-3"
              ref={index === 0 ? field.ref : undefined}
              checked={field.value.includes(item.id)}
              disabled={
                field.disabled ||
                pending ||
                (!field.value.includes(item.id) && field.value.length >= 50)
              }
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? "attribute-types-error" : undefined}
              onBlur={field.onBlur}
              onCheckedChange={(checked) =>
                field.onChange(
                  checked ? [...field.value, item.id] : field.value.filter((id) => id !== item.id),
                )
              }
            />
            <FieldLabel
              htmlFor={`attribute-type-${item.id}`}
              className="grid grid-cols-1 min-h-11 min-w-0 flex-1 cursor-pointer gap-1 py-1 wrap-anywhere"
            >
              <span>{item.nameTh}</span>
              <span className="text-sm font-normal text-muted-foreground">{item.nameEn}</span>
            </FieldLabel>
          </div>
        ))}
      </div>
      {fieldState.error && <FieldError id="attribute-types-error" errors={[fieldState.error]} />}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          ref={notice}
          role="status"
          tabIndex={-1}
          className="text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {pending
            ? labels.loadingTypes
            : `${labels.typesPage} ${page.page} / ${Math.max(1, page.totalPages)}`}
        </p>
        <div className="flex gap-2">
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
        </div>
      </div>
    </section>
  );
}
