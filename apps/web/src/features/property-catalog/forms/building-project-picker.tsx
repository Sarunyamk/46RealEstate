"use client";
import { useController, useFormContext } from "react-hook-form";
import { buildingMessages as labels } from "@/i18n/messages/back-office/building.th";
import type { BuildingFormValues } from "./building-form.schema";
import { CatalogReferencePicker } from "./catalog-reference-picker";
import {
  catalogReferencePageSchema,
  CATALOG_REFERENCE_PAGE_SIZE,
  type CatalogReferencePage,
} from "./catalog-reference.schema";
async function loadPage(page: number) {
  const response = await fetch(
    `/api/buildings/project-choices?page=${page}&pageSize=${CATALOG_REFERENCE_PAGE_SIZE}`,
    { cache: "no-store", signal: AbortSignal.timeout(8000) },
  );
  if (response.status === 401) return { status: "signed-out" } as const;
  if (response.status === 403) return { status: "forbidden" } as const;
  if (!response.ok) return { status: "unavailable" } as const;
  const parsed = catalogReferencePageSchema.safeParse(await response.json());
  return parsed.success
    ? { status: "ok" as const, data: parsed.data }
    : { status: "unavailable" as const };
}
export function BuildingProjectPicker({
  initial,
  onBusyChange,
  onReload,
}: {
  initial: CatalogReferencePage;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
}) {
  const { control } = useFormContext<BuildingFormValues>();
  const { field, fieldState } = useController({ control, name: "projectId" });
  return (
    <CatalogReferencePicker
      initial={initial}
      field={field}
      error={fieldState.error}
      id="building-projectId"
      loadPage={loadPage}
      onBusyChange={onBusyChange}
      onReload={onReload}
      labels={{
        title: labels.project,
        emptyOption: labels.standalone,
        hint: labels.projectHint,
        loading: labels.loadingProjects,
        page: labels.projectPage,
        previous: labels.previous,
        next: labels.next,
        retry: labels.retry,
        empty: labels.noProjects,
        forbidden: labels.forbidden,
        unavailable: labels.unavailable,
      }}
    />
  );
}
