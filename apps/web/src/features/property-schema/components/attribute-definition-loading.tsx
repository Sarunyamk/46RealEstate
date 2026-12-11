import { Skeleton } from "@46/ui/skeleton";
import { TableSkeleton } from "@46/ui/table-skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";

export function AttributeDefinitionLoading() {
  return (
    <BackOfficeWorkspace active="attributes" showSignOut={false}>
      <section className="grid min-w-0 gap-6" aria-busy="true">
        <header>
          <h1 className="text-3xl font-semibold">{labels.heading}</h1>
          <p className="mt-2 text-muted-foreground">{labels.description}</p>
        </header>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        <TableSkeleton />
        <div aria-hidden="true">
          <Skeleton className="mx-auto h-11 w-64" />
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
