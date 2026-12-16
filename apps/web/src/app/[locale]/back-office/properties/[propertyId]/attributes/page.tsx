import { PropertyAttributesScreen } from "@/features/property-catalog/components/property-attributes-screen";

export default async function PropertyAttributesPage({
  params,
  searchParams,
}: {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [route, query] = await Promise.all([params, searchParams]);
  return <PropertyAttributesScreen propertyId={route.propertyId} searchParams={query} />;
}
