import type { PropertyFormValues } from "./property-form.schema";
export const propertyFormDefaults: PropertyFormValues = {
  internalName: "",
  propertyTypeId: "",
  legacyReference: "",
  areaSqm: "",
  bedrooms: "",
  bathrooms: "",
  floorLabel: "",
  contextMode: "standalone",
  directProjectId: "",
  buildingId: "",
};
