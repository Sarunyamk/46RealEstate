import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { CatalogInputField } from "./catalog-input-field";
import { propertyRoomFields } from "./property-room-fields.config";

export function PropertyRoomFields() {
  return (
    <fieldset className="min-w-0 rounded-lg border border-border p-4">
      <legend className="px-1 font-medium">{labels.roomFacts}</legend>
      <p className="mb-4 text-sm text-muted-foreground">{labels.roomFactsHint}</p>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        {propertyRoomFields.map((field) => (
          <CatalogInputField key={field.name} {...field} />
        ))}
      </div>
    </fieldset>
  );
}
