import { Skeleton } from "@46/ui/skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";

export function AttributeDefinitionCreateLoading() {
  return (
    <BackOfficeWorkspace active="attributes" showSignOut={false}>
      <section className="grid w-full max-w-4xl gap-6" aria-busy="true">
        <h1 className="text-3xl font-semibold">{labels.create}</h1>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        <div aria-hidden="true" className="grid gap-6">
          {[0, 1, 2].map((section) => (
            <div key={section} className="grid gap-5 rounded-xl border border-border bg-card p-6">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-11 w-full" />
              <div className="grid gap-5 sm:grid-cols-2">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
