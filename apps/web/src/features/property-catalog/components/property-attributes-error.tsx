"use client";
import { propertyAttributeMessages as labels } from "@/i18n/messages/back-office/property-attributes.th";
import { PropertyEditorError } from "./property-editor-error";

export function PropertyAttributesError({ retry }: { retry: () => void }) {
  return <PropertyEditorError retry={retry} heading={labels.heading} />;
}
