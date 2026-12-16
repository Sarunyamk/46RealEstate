import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { signInPath } from "@/features/identity/back-office-routes";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import {
  readCatalogProperty,
  readCatalogTypes,
  readPropertyProjects,
  readPropertyBuildings,
} from "@/server/api/properties";
import {
  projectPropertyProjectChoices,
  projectPropertyBuildingChoices,
} from "../forms/property-context-choice.schema";
import { PropertyForm } from "../forms/property-form";
import { Button } from "@46/ui/button";
import { propertyAttributeMessages } from "@/i18n/messages/back-office/property-attributes.th";
import {
  editPropertyPath,
  propertyCatalogPath,
  propertyAttributesPath,
} from "../property-catalog-routes";
export async function PropertyEditScreen({ propertyId }: { propertyId: string }) {
  const [record, types, projects, buildings] = await Promise.all([
    readCatalogProperty(propertyId),
    readCatalogTypes(),
    readPropertyProjects(),
    readPropertyBuildings(),
  ]);
  if ([record, types, projects, buildings].some((result) => result.status === "signed-out"))
    redirect(signInPath);
  if (record.status === "missing") notFound();
  const parsedTypes =
    types.status === "ok" ? propertyTypeChoicePageSchema.safeParse(types.data) : null;
  return (
    <BackOfficeWorkspace active="properties">
      <section className="grid w-full max-w-2xl gap-6">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{labels.edit}</h1>
          <p className="mt-2 text-muted-foreground">{labels.draftHint}</p>
        </header>
        {record.status === "ok" ? (
          <>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={propertyAttributesPath(propertyId)} prefetch={false} />}
              className="justify-self-start"
            >
              {propertyAttributeMessages.action}
            </Button>
            <PropertyForm
              propertyId={propertyId}
              initial={record.data}
              types={
                parsedTypes?.success ? parsedTypes.data : { page: 1, totalPages: 0, items: [] }
              }
              typeError={parsedTypes?.success ? undefined : labels.unavailable}
              projects={
                projects.status === "ok" ? projectPropertyProjectChoices(projects.data) : null
              }
              buildings={
                buildings.status === "ok" ? projectPropertyBuildingChoices(buildings.data) : null
              }
            />
          </>
        ) : (
          <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
            <p role="alert">
              {record.status === "forbidden" ? labels.forbidden : labels.unavailable}
            </p>
            <Link
              href={editPropertyPath(propertyId)}
              prefetch={false}
              className="inline-flex min-h-11 items-center underline"
            >
              {labels.retry}
            </Link>
            <Link
              href={propertyCatalogPath}
              prefetch={false}
              className="inline-flex min-h-11 items-center underline"
            >
              {labels.back}
            </Link>
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
