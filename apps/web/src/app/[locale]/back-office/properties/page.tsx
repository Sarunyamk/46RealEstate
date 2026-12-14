import { PropertyCatalogScreen } from "@/features/property-catalog/components/property-catalog-screen";
export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PropertyCatalogScreen searchParams={await searchParams} />;
}
