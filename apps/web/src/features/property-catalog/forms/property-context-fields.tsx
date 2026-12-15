"use client";
import { useController, useFormContext } from "react-hook-form";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import type { PropertyFormValues } from "./property-form.schema";
import type { CatalogReferencePage, CatalogReferenceSelection } from "./catalog-reference.schema";
import { PropertyContextPicker } from "./property-context-picker";
const modes = [
  { value: "standalone", label: labels.standalone },
  { value: "project", label: labels.inProject },
  { value: "building", label: labels.inBuilding },
] as const;
export function PropertyContextFields({
  projects,
  buildings,
  busy,
  onBusyChange,
  onReload,
  initialSelections,
}: {
  projects: CatalogReferencePage | null;
  buildings: CatalogReferencePage | null;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
  initialSelections?:
    | { project: CatalogReferenceSelection | null; building: CatalogReferenceSelection | null }
    | undefined;
}) {
  const { control, setValue, clearErrors } = useFormContext<PropertyFormValues>();
  const { field } = useController({ control, name: "contextMode" });
  const mode = field.value;
  return (
    <div className="grid gap-4 rounded-lg border border-border bg-muted/30 p-4">
      <Field>
        <FieldLabel htmlFor="catalog-contextMode">{labels.contextMode}</FieldLabel>
        <NativeSelect
          {...field}
          id="catalog-contextMode"
          className="w-full"
          disabled={busy}
          aria-describedby="catalog-context-hint"
          onChange={(event) => {
            field.onChange(event.target.value);
            setValue("directProjectId", "");
            setValue("buildingId", "");
            clearErrors(["directProjectId", "buildingId"]);
            onReload();
          }}
        >
          {modes.map((item) => (
            <NativeSelectOption key={item.value} value={item.value}>
              {item.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <p id="catalog-context-hint" className="text-sm text-muted-foreground">
          {labels.contextHint}
        </p>
      </Field>
      {mode !== "standalone" && (
        <PropertyContextPicker
          key={mode}
          kind={mode}
          initial={mode === "project" ? projects : buildings}
          initialSelection={initialSelections?.[mode] ?? undefined}
          onBusyChange={onBusyChange}
          onReload={onReload}
        />
      )}
    </div>
  );
}
