import { PropertyTypeScreen } from "@/features/property-schema/components/property-type-screen";

export default async function PropertyTypesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PropertyTypeScreen searchParams={await searchParams} />;
}
