"use client";

import { PropertySchemaMutationNotice } from "./property-schema-mutation-notice";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";

export function PropertyTypeArchiveNotice() {
  return <PropertySchemaMutationNotice message={labels.archiveSuccess} />;
}
