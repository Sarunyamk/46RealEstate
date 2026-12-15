"use client";
import { useController, useFormContext } from "react-hook-form";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import type { PropertyFormValues } from "./property-form.schema";
import { CatalogReferencePicker } from "./catalog-reference-picker";
import {
  catalogReferencePageSchema,
  CATALOG_REFERENCE_PAGE_SIZE,
  type CatalogReferencePage,
  type CatalogReferenceSelection,
} from "./catalog-reference.schema";
async function loadPage(kind: "project" | "building", page: number) {
  const response = await fetch(
    `/api/properties/${kind}-choices?page=${page}&pageSize=${CATALOG_REFERENCE_PAGE_SIZE}`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (response.status === 401) return { status: "signed-out" } as const;
  if (response.status === 403) return { status: "forbidden" } as const;
  if (!response.ok) return { status: "unavailable" } as const;
  const parsed = catalogReferencePageSchema.safeParse(await response.json());
  return parsed.success
    ? { status: "ok" as const, data: parsed.data }
    : { status: "unavailable" as const };
}
export function PropertyContextPicker({
  kind,
  initial,
  onBusyChange,
  onReload,
  initialSelection,
}: {
  kind: "project" | "building";
  initial: CatalogReferencePage | null;
  initialSelection?: CatalogReferenceSelection | undefined;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
}) {
  const { control } = useFormContext<PropertyFormValues>();
  const { field, fieldState } = useController({
    control,
    name: kind === "project" ? "directProjectId" : "buildingId",
  });
  const isProject = kind === "project";
  return (
    <CatalogReferencePicker
      initial={initial ?? { page: 1, totalPages: 0, items: [] }}
      initialError={initial ? undefined : labels.unavailable}
      initialSelection={initialSelection}
      field={field}
      error={fieldState.error}
      id={`catalog-${field.name}`}
      required
      loadPage={(page) => loadPage(kind, page)}
      onBusyChange={onBusyChange}
      onReload={onReload}
      labels={{
        title: isProject ? labels.project : labels.building,
        emptyOption: isProject ? labels.chooseProject : labels.chooseBuilding,
        hint: isProject ? labels.projectHint : labels.buildingHint,
        selected: isProject ? labels.selectedProject : labels.selectedBuilding,
        loading: isProject ? labels.loadingProjects : labels.loadingBuildings,
        page: isProject ? labels.projectPage : labels.buildingPage,
        previous: labels.previous,
        next: labels.next,
        retry: labels.retry,
        empty: isProject ? labels.noProjects : labels.noBuildings,
        forbidden: labels.forbidden,
        unavailable: labels.unavailable,
      }}
    />
  );
}
