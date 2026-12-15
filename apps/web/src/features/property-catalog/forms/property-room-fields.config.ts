import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
export const propertyRoomFields = [
  { name: "bedrooms", label: labels.bedrooms, hint: labels.bedroomsHint, inputMode: "numeric" },
  { name: "bathrooms", label: labels.bathrooms, hint: labels.bathroomsHint, inputMode: "numeric" },
  { name: "floorLabel", label: labels.floorLabel, hint: labels.floorHint, inputMode: "text" },
] as const;
