import type { PropertyEditorData } from "../forms/property-editor.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { formatCatalogArea } from "../property-catalog-presentation";
import { PropertyContextSummary } from "./property-context-summary";
import { PropertyRoomSummary } from "./property-room-summary";
export function PropertyEditorSnapshot({ record }: { record: PropertyEditorData }) {
  return (
    <dl className="grid gap-3 text-sm">
      <div>
        <dt className="text-muted-foreground">{labels.roomFacts}</dt>
        <dd>
          <PropertyRoomSummary facts={record} />
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.internalName}</dt>
        <dd className="wrap-anywhere">{record.internalName}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.type}</dt>
        <dd>
          {record.propertyType.nameTh}
          {record.propertyType.archived && (
            <span className="block text-muted-foreground">{labels.archivedType}</span>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.context}</dt>
        <dd>
          <PropertyContextSummary project={record.project} building={record.building} />
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.area}</dt>
        <dd>{formatCatalogArea(record.areaSqm, labels.unknown)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{labels.legacy}</dt>
        <dd className="wrap-anywhere">{record.legacyReference ?? labels.unknown}</dd>
      </div>
    </dl>
  );
}
