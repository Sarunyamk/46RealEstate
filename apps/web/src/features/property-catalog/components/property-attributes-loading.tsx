import { Skeleton } from "@46/ui/skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { propertyAttributeMessages as labels } from "@/i18n/messages/back-office/property-attributes.th";

export function PropertyAttributesLoading() {
  return (
    <BackOfficeWorkspace active="properties" showSignOut={false}>
      <section aria-busy="true" className="grid min-w-0 max-w-5xl gap-6">
        <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{labels.heading}</h1>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        <div aria-hidden="true" className="grid gap-6">
          <Skeleton className="h-11 w-48" />
          <Skeleton className="h-52 w-full rounded-xl" />
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-72 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="mx-auto h-24 w-64" />
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
