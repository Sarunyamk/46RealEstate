import { Skeleton } from "@46/ui/skeleton";
import { TableSkeleton } from "@46/ui/table-skeleton";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { projectMessages as labels } from "@/i18n/messages/back-office/project.th";
export function ProjectLoading({ create = false }: { create?: boolean }) {
  return (
    <BackOfficeWorkspace active="projects" showSignOut={false}>
      <section aria-busy="true" className="grid gap-6">
        <h1 className="text-3xl font-semibold">{create ? labels.create : labels.heading}</h1>
        <p role="status" className="sr-only">
          {labels.loading}
        </p>
        {create ? (
          <div
            aria-hidden="true"
            className="grid max-w-2xl gap-5 rounded-xl border border-border bg-card p-6"
          >
            <Skeleton className="h-12 w-full" />
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
            <Skeleton className="h-11 w-40" />
          </div>
        ) : (
          <>
            <Skeleton className="h-11 w-40" />
            <TableSkeleton columns={6} />
            <Skeleton className="mx-auto h-11 w-64" />
          </>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
