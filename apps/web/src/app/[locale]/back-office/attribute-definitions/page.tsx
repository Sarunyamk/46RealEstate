import { AttributeDefinitionScreen } from "@/features/property-schema/components/attribute-definition-screen";

export default async function AttributeDefinitionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <AttributeDefinitionScreen searchParams={await searchParams} />;
}
