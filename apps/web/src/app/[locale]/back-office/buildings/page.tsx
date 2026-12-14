import { BuildingScreen } from "@/features/property-catalog/components/building-screen";
export default async function BuildingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BuildingScreen searchParams={await searchParams} />;
}
