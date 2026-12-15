import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { propertyRoomFields } from "../forms/property-room-fields.config";
import type { PropertyRoomView } from "../forms/property-room.schema";

export function PropertyRoomSummary({ facts }: { facts: PropertyRoomView }) {
  return (
    <dl className="grid gap-1 text-sm">
      {propertyRoomFields.map(({ name, label }) => (
        <div key={name} className="flex flex-wrap gap-x-2">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="wrap-anywhere">{facts[name] ?? labels.unknown}</dd>
        </div>
      ))}
    </dl>
  );
}
