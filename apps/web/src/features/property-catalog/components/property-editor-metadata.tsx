import type { PropertyEditorData } from "../forms/property-editor.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { catalogDates } from "../property-catalog-presentation";
export function PropertyEditorMetadata({ record }: { record: PropertyEditorData }) {
  const rows = [
    { label: labels.property, value: record.propertyCode },
    { label: labels.creator, value: record.createdByName },
    { label: labels.createdAt, value: catalogDates.format(new Date(record.createdAt)) },
    { label: labels.updatedAt, value: catalogDates.format(new Date(record.updatedAt)) },
  ];
  return (
    <dl
      aria-label={labels.editMetadata}
      className="grid gap-3 rounded-lg border border-border bg-muted p-4 text-sm sm:grid-cols-2"
    >
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="font-medium wrap-anywhere">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
