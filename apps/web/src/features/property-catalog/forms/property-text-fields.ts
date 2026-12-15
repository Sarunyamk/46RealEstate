import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
export const propertyTextFields = [
  {
    name: "internalName",
    label: labels.internalName,
    hint: labels.internalNameHint,
    required: true,
  },
  { name: "areaSqm", label: labels.area, hint: labels.areaHint },
  { name: "legacyReference", label: labels.legacy, hint: labels.legacyHint },
] as const;
