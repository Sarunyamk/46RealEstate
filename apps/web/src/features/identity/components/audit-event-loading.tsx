import { Skeleton } from "@46/ui/skeleton";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { BackOfficeWorkspace } from "./back-office-workspace";

const rows = [1, 2, 3, 4, 5];

export function AuditEventLoading() {
  const { audit } = backOfficeMessages;
  return (
    <BackOfficeWorkspace active="audit" showSignOut={false}>
      <p role="status" className="sr-only">
        {audit.loading}
      </p>
      <section className="grid min-w-0 gap-6" aria-busy="true">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{audit.heading}</h1>
          <p className="mt-2 text-muted-foreground">{audit.description}</p>
        </header>
        <div aria-hidden="true" className="overflow-hidden rounded-lg border border-border bg-card">
          <Skeleton className="h-11 w-full rounded-none" />
          {rows.map((row) => (
            <div
              key={row}
              className="flex min-h-16 items-center gap-4 border-b border-border px-4 last:border-b-0"
            >
              <Skeleton className="h-4 w-5" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="ms-auto h-6 w-14 rounded-full" />
            </div>
          ))}
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
