import { Skeleton } from "@46/ui/skeleton";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import type { PropertyEditorData } from "../forms/property-editor.schema";

export function PropertyArchiveIdentity({
  target,
  loading,
}: {
  target: Pick<PropertyEditorData, "internalName" | "propertyCode">;
  loading: boolean;
}) {
  return loading ? (
    <div className="grid gap-3 rounded-lg bg-muted p-4" aria-hidden="true">
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-5 w-32" />
    </div>
  ) : (
    <dl className="grid gap-3 rounded-lg bg-muted p-4 text-sm" aria-live="polite">
      <div>
        <dt className="text-muted-foreground">{labels.internalName}</dt>
        <dd className="font-medium wrap-anywhere">{target.internalName}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.property}</dt>
        <dd>{target.propertyCode}</dd>
      </div>
    </dl>
  );
}
