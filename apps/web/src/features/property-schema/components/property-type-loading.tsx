import { Skeleton } from "@46/ui/skeleton";
import { TableSkeleton } from "@46/ui/table-skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";

export function PropertyTypeLoading() {
  return (
    <BackOfficeWorkspace active="propertyTypes" showSignOut={false}>
      <section className="grid gap-6" aria-busy="true">
        <h1 className="text-3xl font-semibold">{labels.heading}</h1>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        <div aria-hidden="true" className="grid gap-4">
          <Skeleton className="h-11 w-44" />
          <TableSkeleton />
          <Skeleton className="mx-auto h-11 w-64" />
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
