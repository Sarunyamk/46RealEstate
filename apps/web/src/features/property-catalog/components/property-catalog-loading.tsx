import { Skeleton } from "@46/ui/skeleton";
import { TableSkeleton } from "@46/ui/table-skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
export function PropertyCatalogLoading({
  create = false,
  edit = false,
}: {
  create?: boolean;
  edit?: boolean;
}) {
  return (
    <BackOfficeWorkspace active="properties" showSignOut={false}>
      <section aria-busy="true" className="grid gap-6">
        <h1 className="text-3xl font-semibold">
          {edit ? labels.edit : create ? labels.create : labels.heading}
        </h1>
        <p role="status" className="sr-only">
          {edit ? labels.loadingEditor : labels.loading}
        </p>
        {create || edit ? (
          <div
            aria-hidden="true"
            className="grid max-w-2xl gap-5 rounded-xl border border-border bg-card p-6"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-20 w-full" />
            ))}
            <div className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
              <Skeleton className="h-6 w-40 sm:col-span-2" />
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <Skeleton className="h-11 w-48" />
            <TableSkeleton columns={11} />
            <Skeleton className="mx-auto h-11 w-64" />
          </>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
