"use client";
import { useController, useFormContext } from "react-hook-form";
import {
  propertyTypeChoicePageSchema,
  type PropertyTypeChoicePage,
} from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import type { PropertyFormValues } from "./property-form.schema";
import { CatalogReferencePicker } from "./catalog-reference-picker";
import {
  CATALOG_REFERENCE_PAGE_SIZE,
  type CatalogReferenceSelection,
} from "./catalog-reference.schema";
const toPage = (page: PropertyTypeChoicePage) => ({
  ...page,
  items: page.items.map((item) => ({ id: item.id, label: item.nameTh })),
});
async function loadPage(page: number) {
  const response = await fetch(
    `/api/properties/type-choices?page=${page}&pageSize=${CATALOG_REFERENCE_PAGE_SIZE}`,
    { cache: "no-store", signal: AbortSignal.timeout(8000) },
  );
  if (response.status === 401) return { status: "signed-out" } as const;
  if (response.status === 403) return { status: "forbidden" } as const;
  if (!response.ok) return { status: "unavailable" } as const;
  const parsed = propertyTypeChoicePageSchema.safeParse(await response.json());
  return parsed.success
    ? { status: "ok" as const, data: toPage(parsed.data) }
    : { status: "unavailable" as const };
}
export function CatalogTypePicker({
  initial,
  onBusyChange,
  onReload,
  initialSelection,
  initialError,
}: {
  initial: PropertyTypeChoicePage;
  initialSelection?: CatalogReferenceSelection | undefined;
  initialError?: string | undefined;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
}) {
  const { control } = useFormContext<PropertyFormValues>();
  const { field, fieldState } = useController({ control, name: "propertyTypeId" });
  return (
    <CatalogReferencePicker
      initial={toPage(initial)}
      initialSelection={initialSelection}
      initialError={initialError}
      field={field}
      error={fieldState.error}
      id="catalog-propertyTypeId"
      required
      loadPage={loadPage}
      onBusyChange={onBusyChange}
      onReload={onReload}
      labels={{
        title: labels.type,
        emptyOption: labels.chooseType,
        loading: labels.loadingTypes,
        page: labels.typePage,
        previous: labels.previous,
        next: labels.next,
        retry: labels.retry,
        empty: labels.noTypes,
        forbidden: labels.forbidden,
        unavailable: labels.unavailable,
      }}
    />
  );
}
