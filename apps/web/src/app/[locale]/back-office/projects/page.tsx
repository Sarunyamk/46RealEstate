import { ProjectScreen } from "@/features/property-catalog/components/project-screen";
export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ProjectScreen searchParams={await searchParams} />;
}
