import { PropertyEditScreen } from "@/features/property-catalog/components/property-edit-screen";
export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  return <PropertyEditScreen propertyId={(await params).propertyId} />;
}
