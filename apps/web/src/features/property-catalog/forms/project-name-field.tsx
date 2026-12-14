import { CatalogContextNameField } from "./catalog-context-name-field";
export function ProjectNameField({ name, label }: { name: "nameTh" | "nameEn"; label: string }) {
  return <CatalogContextNameField name={name} label={label} idPrefix="project" />;
}
